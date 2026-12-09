
import { useEffect, useRef, useState } from "react";
import type { OnBackGesture } from "@/backGesture";
import type { Input } from "@/input/input";
import { capturingPads } from "@/input/padPresses";

export type Overlay =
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
    if (!playing) return;

    return input.onEvent((event) => {
      if (capturingPads()) return;

      // L'événement pauseMenu est volontairement ignoré.
      if (event === "editor") show("editor");
    });
  }, [input, playing]);

  useEffect(() => {
    if (editing) return;

    return onBackGesture(() => {
      if (!latest.current) return;

      // Retour direct au jeu, sans afficher de menu intermédiaire.
      show(undefined);
    });
  }, [onBackGesture, editing]);

  return { overlay, show };
}
