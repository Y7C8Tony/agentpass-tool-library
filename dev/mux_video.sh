#!/usr/bin/env bash
set -euo pipefail
# Usage: dev/mux_video.sh <screen.webm> <voice.wav|voice.m4a> [out.mp4]
screen="${1:?screen recording is required}"
voice="${2:?voice recording is required}"
out="${3:-dev/video/agentpass-final.mp4}"
mkdir -p "$(dirname "$out")"
ffmpeg -y -i "$screen" -i "$voice" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a aac -b:a 160k \
  -shortest "$out"
echo "Wrote $out"
