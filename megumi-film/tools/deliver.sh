#!/usr/bin/env bash
# Convert Remotion renders into delivery files: yuv420p, TV range, BT.709, +faststart.
# Usage: bash tools/deliver.sh   (expects out/megumi-film-4k-master.mp4 and out/megumi-film-vertical-1080x1920.mp4)
set -euo pipefail
cd "$(dirname "$0")/.."
D=deliverables
VF="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p"
TAGS=(-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
X264=(-c:v libx264 -profile:v high -preset medium -tune film -movflags +faststart)

# 1) 4K UHD master (high quality)
ffmpeg -v error -y -i out/megumi-film-4k-master.mp4 -vf "$VF" "${X264[@]}" -crf 17 -level 5.1 "${TAGS[@]}" \
  -c:a copy "$D/MEGUMI_NatureRefined_60s_4K-UHD_master.mp4"
# 2) silent 4K picture (for re-dubbing / other languages)
ffmpeg -v error -y -i "$D/MEGUMI_NatureRefined_60s_4K-UHD_master.mp4" -an -c:v copy -movflags +faststart \
  "$D/MEGUMI_NatureRefined_60s_4K-UHD_silent.mp4"
# 3) 4K share version, < 100 MB (2-pass, 12 Mbps)
ffmpeg -v error -y -i out/megumi-film-4k-master.mp4 -vf "$VF" -c:v libx264 -profile:v high -preset medium -tune film \
  -b:v 12M -maxrate 18M -bufsize 24M -pass 1 -passlogfile /tmp/claude-0/x264pass -an -f mp4 /dev/null
ffmpeg -v error -y -i out/megumi-film-4k-master.mp4 -vf "$VF" -c:v libx264 -profile:v high -preset medium -tune film \
  -b:v 12M -maxrate 18M -bufsize 24M -pass 2 -passlogfile /tmp/claude-0/x264pass -level 5.1 "${TAGS[@]}" \
  -c:a copy -movflags +faststart "$D/MEGUMI_NatureRefined_60s_4K-UHD_share.mp4"
# 4) vertical 9:16 social cut
ffmpeg -v error -y -i out/megumi-film-vertical-1080x1920.mp4 -vf "$VF" "${X264[@]}" -crf 18 -level 4.2 "${TAGS[@]}" \
  -c:a copy "$D/MEGUMI_NatureRefined_60s_Vertical_1080x1920.mp4"
# 5) 720p review copy from the final master
ffmpeg -v error -y -i out/megumi-film-4k-master.mp4 \
  -vf "scale=1280:720:flags=lanczos:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p" \
  "${X264[@]}" -crf 20 "${TAGS[@]}" -c:a aac -b:a 192k "$D/MEGUMI_NatureRefined_60s_720p_review.mp4"
ls -la "$D"
