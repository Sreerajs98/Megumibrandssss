import React from "react";
import { Composition, Still } from "remotion";
import { Film } from "./Film";
import { Thumbnail } from "./Thumbnail";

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
  </>
);
