FROM python:3.12-slim
WORKDIR /app

RUN pip install --no-cache-dir uv

COPY discord_worker/pyproject.toml discord_worker/uv.lock ./
RUN uv sync --frozen --no-dev

COPY discord_worker/ ./

EXPOSE 8010

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8010/health', timeout=4)"]

CMD ["uv", "run", "--no-sync", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8010"]
