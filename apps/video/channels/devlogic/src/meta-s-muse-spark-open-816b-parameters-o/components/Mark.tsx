import React from "react";
import { Logo } from "../../shared/Logo";

/**
 * `Logo` bound to this video's resource folder. Apple's mark is black, so it
 * always gets the light plate — the owner's rule is to change the ground
 * under a mark, never the mark.
 */
export const Mark: React.FC<Omit<React.ComponentProps<typeof Logo>, "dir">> = (props) => (
  <Logo dir="yt-video-57" {...props} plate={props.plate ?? props.name === "apple"} />
);
