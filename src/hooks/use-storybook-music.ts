import { useCallback, useEffect, useRef, useState } from "react";

import { StorybookMusic } from "@/lib/storybook-music";

/** Music that only ever starts from a tap, keeps playing across page turns and can be paused. */
export function useStorybookMusic(src: string | null) {
  const player = useRef<StorybookMusic | null>(null);
  const srcRef = useRef(src);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);

  const start = useCallback(() => {
    player.current ??= new StorybookMusic();
    player.current.play(srcRef.current);
    playingRef.current = true;
    setPlaying(true);
  }, []);

  const stop = useCallback(() => {
    player.current?.pause();
    playingRef.current = false;
    setPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    if (playingRef.current) stop();
    else start();
  }, [start, stop]);

  // A new audio source swaps in without needing another tap.
  useEffect(() => {
    if (srcRef.current === src) return;
    srcRef.current = src;
    if (playingRef.current) player.current?.play(src);
  }, [src]);

  // Go quiet when the phone is locked or the tab is in the background.
  useEffect(() => {
    const onVisibility = () => {
      if (!playingRef.current) return;
      if (document.hidden) player.current?.pause();
      else player.current?.play(srcRef.current);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      player.current?.dispose();
      player.current = null;
    };
  }, []);

  return { playing, start, toggle };
}
