#!/usr/bin/env bash
# Downloads captions and metadata for every video of the channel in channel.config.json.
# Needs yt-dlp: https://github.com/yt-dlp/yt-dlp
set -euo pipefail
cd "$(dirname "$0")/.."
URL=$(node -p "require('./channel.config.json').url")
mkdir -p captions
yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "en-orig,en" --sub-format json3 \
  --write-info-json --sleep-requests 1 --sleep-subtitles 2 \
  -o "captions/%(id)s.%(ext)s" "$URL/videos"
