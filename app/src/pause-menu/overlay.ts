
import { useEffect, useRef, useState } from "react";
import type { OnBackGesture } from "@/backGesture";
import type { Input } from "@/input/input";
import { capturingPads } from "@/input/padPresses";
import { navigate } from "@/plugin-kit/motion";

export type Overlay =
  | "menu"
  | "editor"
  | "saveState"
  | "loadState"
  | "cheats"
  | "transferPak"
  | "skin"
  | "research"
  | "pokemonInfo"
  | "achievements"
  | "achievement";

const backFrom: Record<Exclude<Overlay, "editor">, Overlay | undefined> = {
  menu: undefined,
  saveState: undefined,
  loadState: undefined,
  cheats: undefined,
  transferPak: undefined,
  skin: undefined,
  research: undefined,
  pokemonInfo: undefined,
  achievements: undefined,
  achievement: undefined,
};

export function useOverlay(input: Input, onBackGesture: OnBackGesture) {
  const [overlay, show] = useState<Overlay>();
  const playing = overlay === undefined;
  const editing = overlay === "editor";
  const latest = useRef(overlay);
  latest.current = overlay;

  useEffect(() => {
    if (playing) return input.attach(window);
  }, [input, playing]);

  useEffect(() => {
    if (overlay && overlay !== "menu") return;

    return input.onEvent((event) => {
      if (capturingPads()) return;

      // L'événement pauseMenu n'ouvre plus aucun menu.
      if (event === "editor") show("editor");
    });
  }, [input, overlay]);

  useEffect(() => {
    if (editing) return;

    return onBackGesture(() => {
      const from = latest.current;

      if (!from) return;

      const to = from === "editor" ? undefined : backFrom[from];

      if (to) {
        navigate("back", () => show(to));
      } else {
        show(undefined);
      }
    });
  }, [onBackGesture, editing]);

  return { overlay, show };
}
