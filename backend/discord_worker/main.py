import asyncio
import ipaddress
import logging
import math
import os
import sys
import time
from contextlib import asynccontextmanager

import discord
from discord.ext import commands
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from utils import get_activities_and_mood, get_app_icon_url

# ------------------ #

load_dotenv()

APP_ID = os.environ["APP_ID"]
TOKEN = os.environ["TOKEN"]

STALE_DATA_GRACE_SECONDS = float(os.environ.get("DISI_STALE_GRACE_SECONDS", "30"))
WATCHDOG_INTERVAL_SECONDS = float(os.environ.get("DISI_WATCHDOG_INTERVAL_SECONDS", "15"))
WATCHDOG_DISCONNECT_TIMEOUT_SECONDS = float(
    os.environ.get("DISI_WATCHDOG_TIMEOUT_SECONDS", "90")
)

discord.utils.setup_logging(root=False)
logger = logging.getLogger("discord_worker")
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(
        logging.Formatter(
            "[{asctime}] [{levelname:<8}] {name}: {message}",
            "%Y-%m-%d %H:%M:%S",
            style="{",
        )
    )
    logger.addHandler(_handler)
logger.setLevel(logging.INFO)


class Bot(commands.Bot):
    def __init__(self):
        super().__init__(
            command_prefix="ref!",
            intents=discord.Intents.all(),
            application_id=APP_ID,
        )
        self.gateway_connected: bool = False
        self.disconnected_since: float | None = None
        self.started_at: float | None = None
        self.last_ready_at: float | None = None

    async def on_connect(self):
        logger.info("Discord Gateway connected.")

    async def on_ready(self):
        self.gateway_connected = True
        self.disconnected_since = None
        self.last_ready_at = time.monotonic()
        logger.info(
            "Discord bot ready as %s (guilds=%d).",
            self.user,
            len(self.guilds),
        )

    async def on_resumed(self):
        self.gateway_connected = True
        self.disconnected_since = None
        logger.info("Discord Gateway session resumed.")

    async def on_disconnect(self):
        self.gateway_connected = False
        if self.disconnected_since is None:
            self.disconnected_since = time.monotonic()
        logger.warning("Discord Gateway disconnected.")

    def is_ws_open(self) -> bool:
        return bool(self.ws and self.ws.open)

    def disconnected_seconds(self) -> float:
        if self.gateway_connected and self.is_ws_open():
            return 0.0
        if self.disconnected_since is not None:
            return round(max(0.0, time.monotonic() - self.disconnected_since), 1)
        return 0.0

    def is_healthy(self, max_disconnect_seconds: float = STALE_DATA_GRACE_SECONDS) -> bool:
        if self.is_closed() or not self.is_ready() or not self.guilds:
            return False
        if self.gateway_connected and self.is_ws_open():
            return True
        if self.disconnected_since is not None:
            return (time.monotonic() - self.disconnected_since) < max_disconnect_seconds
        return False

    def health_snapshot(self) -> dict:
        latency_ms = (
            round(self.latency * 1000)
            if math.isfinite(self.latency)
            else None
        )
        healthy = self.is_healthy()
        return {
            "status": "ok" if healthy else "unhealthy",
            "bot_ready": self.is_ready(),
            "bot_closed": self.is_closed(),
            "gateway_connected": self.gateway_connected and self.is_ws_open(),
            "guilds": len(self.guilds),
            "latency_ms": latency_ms,
            "disconnected_seconds": self.disconnected_seconds(),
        }


bot = Bot()


@asynccontextmanager
async def lifespan(app: FastAPI):
    shutting_down = False
    bot.started_at = time.monotonic()

    async def _trigger_fatal_restart(reason: str) -> None:
        if shutting_down:
            return
        logger.critical("%s — exiting process so container restarts.", reason)
        try:
            if not bot.is_closed():
                await asyncio.wait_for(bot.close(), timeout=5.0)
        except Exception:
            logger.exception("Error while closing Discord bot during fatal exit")
        sys.stdout.flush()
        sys.stderr.flush()
        os._exit(1)

    async def _run_bot() -> None:
        try:
            await bot.start(TOKEN)
        except asyncio.CancelledError:
            raise
        except Exception as exc: 
            logger.exception("Discord bot task crashed: %s", exc)  # noqa: TRY401
            await _trigger_fatal_restart(f"Discord bot task crashed: {exc}")
        else:
            if not shutting_down:
                await _trigger_fatal_restart("Discord bot task exited unexpectedly")

    async def _watchdog() -> None:
        while not shutting_down:
            await asyncio.sleep(WATCHDOG_INTERVAL_SECONDS)
            if shutting_down:
                return

            now = time.monotonic()

            if bot.is_closed():
                await _trigger_fatal_restart("Discord bot closed unexpectedly")
                return

            if not bot.is_ready():
                if (
                    bot.started_at is not None
                    and (now - bot.started_at) >= WATCHDOG_DISCONNECT_TIMEOUT_SECONDS
                ):
                    await _trigger_fatal_restart(
                        "Discord bot failed to become ready within "
                        f"{WATCHDOG_DISCONNECT_TIMEOUT_SECONDS:.0f}s"
                    )
                    return
                continue

            if bot.gateway_connected and bot.is_ws_open():
                bot.disconnected_since = None
                continue

            if bot.disconnected_since is None:
                bot.disconnected_since = now
                logger.warning(
                    "Discord Gateway socket is not open; monitoring reconnect."
                )

            disconnected_for = now - bot.disconnected_since
            if disconnected_for >= WATCHDOG_DISCONNECT_TIMEOUT_SECONDS:
                await _trigger_fatal_restart(
                    f"Discord Gateway disconnected for {disconnected_for:.0f}s "
                    f"(timeout {WATCHDOG_DISCONNECT_TIMEOUT_SECONDS:.0f}s)"
                )
                return

    bot_task = asyncio.create_task(_run_bot(), name="discord-bot")
    watchdog_task = asyncio.create_task(_watchdog(), name="discord-watchdog")
    try:
        yield
    finally:
        shutting_down = True
        watchdog_task.cancel()
        if not bot.is_closed():
            await bot.close()
        bot_task.cancel()
        await asyncio.gather(bot_task, watchdog_task, return_exceptions=True)


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.environ.get(
            "DISI_CORS_ORIGINS",
            "https://disi.bennynguyen.dev,https://disi.fyi,"
            "http://localhost:5173,http://localhost:1911",
        ).split(",")
        if origin.strip()
    ],
    allow_origin_regex=os.environ.get(
        "DISI_CORS_ORIGIN_REGEX",
        r"^https://([a-z0-9-]+\.)?disi\.fyi$",
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_client_ip(request: Request) -> str:
    """Resolve the real client IP behind Cloudflare Tunnel / reverse proxies."""
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        return cf_ip.strip()
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return get_remote_address(request)


limiter = Limiter(key_func=get_client_ip)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ------------------ #


def require_bot_healthy() -> discord.Guild:
    if not bot.is_healthy():
        raise HTTPException(
            status_code=503,
            detail="Discord bot is temporarily disconnected from the Gateway.",
        )
    return bot.guilds[0]


@app.get("/")
def home():
    return {
        "message": "API of Refiner Discord Bot",
        **bot.health_snapshot(),
    }


@app.get("/health")
def health():
    snapshot = bot.health_snapshot()
    status_code = 200 if snapshot["status"] == "ok" else 503
    return JSONResponse(content=snapshot, status_code=status_code)


def is_internal_request(request: Request) -> bool:
    """Exempt direct internal Docker/loopback calls (e.g. from backend API)
    from the per-IP public rate limit while still limiting proxied public traffic."""
    if request.headers.get("x-forwarded-for") or request.headers.get(
        "cf-connecting-ip"
    ):
        return False
    host = request.client.host if request.client else ""
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_private or ip.is_loopback
    except ValueError:
        return False


@app.get("/user/{id}")
@limiter.limit("60/minute", exempt_when=is_internal_request)
async def get_user_info(
    request: Request, id: str, full: str = "false", extend: str = ""
):
    if not id:
        raise HTTPException(status_code=400, detail="ID parameter is missing.")
    full_required = full.lower() == "true"

    extended_keys = [key.strip() for key in extend.split(",")] if extend else []

    guild = require_bot_healthy()

    member_short = discord.utils.find(lambda m: str(m.id) == id, guild.members)

    if not member_short:
        raise HTTPException(status_code=404, detail="User not found in the server.")

    activities, mood = get_activities_and_mood(member_short.activities)

    primary_guild = (
        {
            "badge": member_short.primary_guild.badge.url,
            "tag": member_short.primary_guild.tag,
        }
        if member_short.primary_guild and member_short.primary_guild.tag != None
        else None
    )

    if "activity" in extended_keys:
        for act in activities:
            if (
                act["type"] == "playing"
                and not act.get("assets")
                and act.get("application_id")
            ):
                try:
                    act["app_icon"] = await get_app_icon_url(
                        bot, str(act["application_id"])
                    )
                except Exception:  # noqa: BLE001
                    act["app_icon"] = None

    try:
        user_info = {
            "id": str(member_short.id),
            "username": member_short.name,
            "display_name": member_short.display_name,
            "avatar": (
                member_short.avatar.url.replace("size=1024", "size=512")
                if member_short.avatar
                else (
                    member_short.default_avatar.url
                    if member_short.default_avatar
                    else None
                )
            ),
            "status": member_short.raw_status,
            "created_at": member_short.created_at.strftime("%m-%d-%Y"),
            "mood": mood,
            "public_flags": (
                [flag.name for flag in member_short.public_flags.all()]
                if member_short.public_flags
                else None
            ),
        }

        if "primaryGuild" in extended_keys:
            user_info["primary_guild"] = primary_guild

        if "avatarDecoration" in extended_keys:
            user_info["avatar_decoration"] = (
                str(member_short.avatar_decoration)
                if member_short.avatar_decoration
                else None
            )

        if "activity" in extended_keys:
            user_info["activity"] = activities

        if full_required:
            # The followings require full data (which means longer time, about 150-200ms):
            #     - accent_color
            #     - banner

            # Full data => fetch_user => Discord API => 150-200ms

            member = await bot.fetch_user(id)

            user_info["banner"] = (
                member.banner.url.replace("size=512", "size=1024")
                if member.banner
                else None
            )
            user_info["accent_color"] = (
                str(member.accent_color) if member.accent_color else None
            )

        # urls = extract_urls(user_info)
        # user_info["urls"] = urls

        return JSONResponse(content=user_info)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {e!s}")


@app.get("/username/{username}")
@limiter.limit("5/minute")
def get_id(request: Request, username: str):
    if not username:
        raise HTTPException(status_code=400, detail="Username parameter is missing.")

    guild = require_bot_healthy()

    member = discord.utils.find(lambda m: m.name == username, guild.members)

    if not member:
        raise HTTPException(status_code=404, detail="User not found in the server.")

    return {"id": str(member.id)}
