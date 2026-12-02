#!/usr/bin/env bash
# Delivery encodes for MEGUMI teaser 01: yuv420p, TV range, BT.709, +faststart.
# Usage: bash tools/deliver_teaser.sh   (expects out/teaser-4k-raw.mp4 from `npx remotion render MegumiTeaser4K`)
set -euo pipefail
cd "$(dirname "$0")/.."
D=deliverables/teaser-01
mkdir -p "$D/audio"
IN=out/teaser-4k-raw.mp4
CM="in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv"
TAGS=(-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
X264=(-c:v libx264 -profile:v high -preset slow -tune film -movflags +faststart -r 30)

# 1) 4K vertical master 2160x3840
ffmpeg -v error -y -i "$IN" -vf "scale=$CM,format=yuv420p" "${X264[@]}" -crf 17 -maxrate 70M -bufsize 140M -level 5.2 "${TAGS[@]}" \
  -c:a aac -b:a 320k -ar 48000 "$D/MEGUMI_Teaser01_8s_Reel_2160x3840_4K.mp4"
# 2) Instagram Reel upload 1080x1920 (downscaled from 4K = supersampled, cleaner edges)
ffmpeg -v error -y -i "$IN" -vf "scale=1080:1920:flags=lanczos:$CM,format=yuv420p" "${X264[@]}" -crf 17 -level 4.1 \
  -maxrate 20M -bufsize 30M "${TAGS[@]}" -c:a aac -b:a 256k -ar 48000 "$D/MEGUMI_Teaser01_8s_Reel_1080x1920.mp4"
# 3) Reel cover frame (no text) from 2.6 s
ffmpeg -v error -y -ss 2.6 -i "$IN" -frames:v 1 -vf "scale=1080:1920:flags=lanczos" -q:v 2 "$D/MEGUMI_Teaser01_cover_1080x1920.jpg"
# 4) audio
A=public/teaser/audio
ffmpeg -v error -y -i $A/teaser-mix.wav -c:a flac "$D/audio/MEGUMI_Teaser01_final-mix.flac"
ffmpeg -v error -y -i $A/stems/narration.wav -c:a flac "$D/audio/MEGUMI_Teaser01_narration.flac"
ffmpeg -v error -y -i $A/stems/music.wav -i $A/stems/sfx.wav -filter_complex amix=inputs=2:normalize=0 -c:a flac \
  "$D/audio/MEGUMI_Teaser01_background_music+nature-sfx.flac"
ls -la "$D" "$D/audio"
