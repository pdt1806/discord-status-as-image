import re

import discord
from discord import Activity, CustomActivity, Game, Spotify, Streaming

# ------------------ #

ActivityTypes = Activity | Game | CustomActivity | Streaming | Spotify

valid_types = [
    discord.ActivityType.playing,
    discord.ActivityType.streaming,
    discord.ActivityType.listening,
    discord.ActivityType.watching,
    discord.ActivityType.competing,
    discord.ActivityType.custom,
]

# ------------------ #


def serialize_activity(activity: ActivityTypes) -> dict:
    serialized: dict = {
        "type": str(activity.type).replace("ActivityType.", ""),
    }

    match activity.type:
        case discord.ActivityType.listening:
            if isinstance(activity, discord.Spotify):
                serialized.update(
                    {
                        "platform": "Spotify",
                        "name": activity.title,
                        "artists": activity.artists,
                        "album": {
                            "name": activity.album,
                            "cover": activity.album_cover_url,
                        },
                        "timestamps": {
                            "start": str(activity.start),
                            "end": str(activity.end),
                        },
                    }
                )
            else:
                serialized.update(
                    {
                        "name": activity.name,
                        "details": getattr(activity, "details", None),
                        "state": getattr(activity, "state", None),
                        "timestamps": getattr(activity, "timestamps", None),
                        "assets": getattr(activity, "assets", None),
                    }
                )
        case discord.ActivityType.streaming:
            serialized.update(
                {
                    "platform": getattr(activity, "platform", None),
                    "details": getattr(activity, "details", None),
                    "game": getattr(activity, "game", None),
                    "twitch_name": getattr(activity, "twitch_name", None),
                    "timestamps": {
                        "start": str(activity.created_at)
                        if getattr(activity, "created_at", None)
                        else None,
                    },
                    "url": getattr(activity, "url", None),
                    "assets": getattr(activity, "assets", None),
                }
            )
        case _:
            app_id = getattr(activity, "application_id", None)
            serialized.update(
                {
                    "name": activity.name,
                    "application_id": str(app_id) if app_id is not None else None,
                    "details": getattr(activity, "details", None),
                    "state": getattr(activity, "state", None),
                    "timestamps": getattr(activity, "timestamps", None),
                    "assets": getattr(activity, "assets", None),
                }
            )

    return serialized


def get_activities_and_mood(member_activities: tuple[ActivityTypes, ...]):
    try:
        mood = None

        activities = [
            activity for activity in member_activities if activity.type in valid_types
        ]

        # extract custom activity as mood
        custom_activity = next(
            (a for a in activities if a.type == discord.ActivityType.custom), None
        )
        if custom_activity:
            mood = custom_activity.to_dict()
            if custom_activity.emoji and custom_activity.emoji.is_custom_emoji():
                mood["emoji"]["id"] = str(mood["emoji"]["id"])
            activities = [
                a for a in activities if a.type != discord.ActivityType.custom
            ]

        activities.sort(key=lambda activity: activity.type)
        serialized_activities = [serialize_activity(a) for a in activities]

        return serialized_activities, mood
    except Exception:  # noqa: BLE001
        return [], None


def extract_urls(data):
    urls = []
    url_pattern = re.compile(r'https?://[^\s\'",]+')

    ignored_keys = ["display_name", "username"]

    # Recursive function to handle nested structures
    def recurse(item):
        if isinstance(item, str):
            urls.extend(url_pattern.findall(item))
        elif isinstance(item, (list, tuple, set)):
            for sub_item in item:
                recurse(sub_item)
        elif isinstance(item, dict):
            for key, value in item.items():
                if key not in ignored_keys:
                    recurse(value)

    recurse(data)
    return urls


icon_cache = {}


async def get_app_icon_url(bot: discord.Client, app_id: int | str) -> str | None:
    app_id_str = str(app_id)

    if app_id_str in icon_cache:
        return icon_cache[app_id_str]

    route = discord.http.Route(
        "GET", "/applications/{application_id}/rpc", application_id=app_id
    )

    try:
        app_data = await bot.http.request(route)

        if app_data.get("icon"):
            icon_url = (
                f"https://cdn.discordapp.com/app-icons/{app_id}/{app_data['icon']}.png"
            )
            icon_cache[app_id_str] = icon_url
            return icon_url

    except discord.HTTPException:
        pass

    icon_cache[app_id_str] = None
    return None
