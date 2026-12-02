import React from "react";
import { Composition, Still } from "remotion";
import { Film } from "./Film";
import { Thumbnail } from "./Thumbnail";
import { Teaser } from "./teaser/Teaser";

const FPS = 30;
const FRAMES = 60 * FPS;

export const Root: React.FC = () => (
  <>
    {/* Master: 3840x2160, 16:9, 30 fps, 60 s */}
    <Composition id="MegumiFilm4K" component={Film} width={3840} height={2160} fps={FPS} durationInFrames={FRAMES} />
    {/* Same film at 1280x720 for quick review */}
    <Composition id="MegumiFilmPreview" component={Film} width={1280} height={720} fps={FPS} durationInFrames={FRAMES} />
    {/* Vertical social cut, recomposed (not cropped): 1080x1920, 9:16 */}
    <Composition id="MegumiFilmVertical" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={FRAMES} />
    {/* Silent picture-only variant for re-dubbing */}
    <Composition id="MegumiFilm4KSilent" component={Film} defaultProps={{ withAudio: false }} width={3840} height={2160} fps={FPS} durationInFrames={FRAMES} />
    <Still id="Thumbnail" component={Thumbnail} width={3840} height={2160} />
    <Still id="ThumbnailVertical" component={Thumbnail} width={1080} height={1920} />
    {/* Teaser 01: 8 s vertical Reel. 4K vertical master + 1080x1920 upload + small preview */}
    <Composition id="MegumiTeaser4K" component={Teaser} width={2160} height={3840} fps={FPS} durationInFrames={8 * FPS} />
    <Composition id="MegumiTeaserReel" component={Teaser} width={1080} height={1920} fps={FPS} durationInFrames={8 * FPS} />
    <Composition id="MegumiTeaserPreview" component={Teaser} width={540} height={960} fps={FPS} durationInFrames={8 * FPS} />
    <Composition id="MegumiTeaserSilent" component={Teaser} defaultProps={{ withAudio: false }} width={540} height={960} fps={FPS} durationInFrames={8 * FPS} />
  </>
);
