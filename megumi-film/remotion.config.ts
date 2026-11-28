import { Config } from "@remotion/cli/config";

// Rendering defaults for the MEGUMI film.
// The pre-installed Playwright headless shell is used instead of a downloaded browser.
Config.setBrowserExecutable(
  process.env.REMOTION_BROWSER ??
    "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
);
// Software WebGL (SwiftShader via ANGLE) - works on machines without a GPU.
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setAudioCodec("aac");
Config.setAudioBitrate("320k");
Config.setConcurrency(4);
Config.setDelayRenderTimeoutInMilliseconds(120000);
