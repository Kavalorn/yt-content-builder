/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";
import { enableTailwind } from '@remotion/tailwind-v4';

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(enableTailwind);

// Every render tab loads the voice-over and the music before it draws a frame.
// The 28s default left no headroom for the small font requests queued behind
// that traffic, which failed renders with a misleading "Loading font" timeout.
Config.setDelayRenderTimeoutInMilliseconds(120000);
