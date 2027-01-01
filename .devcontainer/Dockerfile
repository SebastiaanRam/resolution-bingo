FROM mcr.microsoft.com/devcontainers/base:bookworm

# Native build toolchain for better-sqlite3 on Node 26, plus sqlite3 CLI for inspecting DBs and backups.
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential python3 sqlite3 \
    && rm -rf /var/lib/apt/lists/*