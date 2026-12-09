
import type { PlusState } from "@/plus/plus";
import { systems, type System } from "@/systems";

export const skinLooks = ["moulded", "frosted"] as const;

export type SkinLook = (typeof skinLooks)[number];

export const lookNames: Record<SkinLook, string> = {
  moulded: "Moulded",
  frosted: "Frosted",
};

export type ColouredButton = { fill: string; label: string };

type PadColours = {
  a: ColouredButton;
  b: ColouredButton;
  z: ColouredButton;
  c: ColouredButton;
  start: string;
};

export type MouldedColours = {
  dpad: string;
  face: string;
  faceLabel: string;
  rubber: string;
  print: string;
  border: string | null;
  n64?: PadColours;
  gc?: PadColours & { xy: ColouredButton };
};

export type Skin = {
  id: string;
  name: string;
  image: string;
  free: boolean;
  tone: "light" | "dark";
  base: string;
  moulded: MouldedColours;
};

export type SkinChoice = { skin: string; look: SkinLook };

const selectedSkins: Record<System, string> = {
  gb: "play-it-loud-red",
  gbc: "teal",
  gba: "black",
  nds: "enamel-navy",
  "3ds": "aqua-blue",
  n64: "gold",
  gc: "jet",
};

export const defaultSkins = Object.fromEntries(
  systems.map((system) => [
    system,
    { skin: selectedSkins[system], look: "moulded" },
  ]),
) as Record<System, SkinChoice>;

const images = import.meta.glob<string>("./assets/skins/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

const image = (file: string) => images[`./assets/skins/${file}.webp`];

const black: MouldedColours = {
  dpad: "#232326",
  face: "#2a2a2e",
  faceLabel: "#8a8a92",
  rubber: "#3a3a40",
  print: "#ffffffcc",
  border: "#141416",
};

const n64Buttons: MouldedColours["n64"] = {
  a: { fill: "#2a48c8", label: "#b9c6ff" },
  b: { fill: "#1f9442", label: "#b4ecc4" },
  z: { fill: "#4a4a52", label: "#b0b0b8" },
  c: { fill: "#e8b923", label: "#3a2a00" },
  start: "#c42a30",
};

export const gcColours: NonNullable<MouldedColours["gc"]> = {
  a: { fill: "#1f9e5a", label: "#c4f0d6" },
  b: { fill: "#cc2f38", label: "#ffd2d4" },
  xy: { fill: "#b4b4bc", label: "#4a4a52" },
  z: { fill: "#6347c4", label: "#dcd4ff" },
  c: { fill: "#f0c419", label: "#3a2a00" },
  start: "#a4a4ac",
};

const n64Gold: MouldedColours = {
  ...black,
  border: "#08080a",
  dpad: "#3a3a3e",
  rubber: "#4a4a50",
  print: "#2a2410cc",
  n64: n64Buttons,
};

const selected: Record<System, Skin> = {
  gb: {
    id: "play-it-loud-red",
    name: "Play It Loud red",
    image: image("gb-play-it-loud-red"),
    free: true,
    tone: "dark",
    base: "#b91f25",
    moulded: black,
  },

  gbc: {
    id: "teal",
    name: "Teal",
    image: image("gbc-teal"),
    free: true,
    tone: "dark",
    base: "#0e7b8c",
    moulded: black,
  },

  gba: {
    id: "black",
    name: "Black",
    image: image("gba-black"),
    free: true,
    tone: "dark",
    base: "#28282b",
    moulded: {
      ...black,
      face: "#4a4a50",
      faceLabel: "#9a9aa2",
      print: "#ffffff99",
      border: "#0a0a0c",
    },
  },

  nds: {
    id: "enamel-navy",
    name: "Enamel Navy",
    image: image("nds-enamel-navy"),
    free: true,
    tone: "dark",
    base: "#202d46",
    moulded: {
      dpad: "#1b2036",
      face: "#232a48",
      faceLabel: "#8f9ac4",
      rubber: "#2a3150",
      print: "#ffffffaa",
      border: null,
    },
  },

  "3ds": {
    id: "aqua-blue",
    name: "Aqua Blue",
    image: image("3ds-aqua-blue"),
    free: true,
    tone: "dark",
    base: "#1a7da4",
    moulded: {
      dpad: "#155f7a",
      face: "#1a6f8e",
      faceLabel: "#a8dcef",
      rubber: "#1a6a86",
      print: "#ffffffcc",
      border: null,
    },
  },

  n64: {
    id: "gold",
    name: "Gold",
    image: image("n64-gold"),
    free: true,
    tone: "light",
    base: "#b7954a",
    moulded: n64Gold,
  },

  gc: {
    id: "jet",
    name: "Jet",
    image: image("gc-jet"),
    free: true,
    tone: "dark",
    base: "#28282a",
    moulded: {
      ...black,
      border: "#08080a",
      gc: gcColours,
    },
  },
};

export const skins: Record<System, Skin[]> = Object.fromEntries(
  systems.map((system) => [system, [selected[system]]]),
) as Record<System, Skin[]>;

export function isSkinChoice(
  system: System,
  value: unknown,
): value is SkinChoice {
  if (typeof value !== "object" || value === null) return false;

  const { skin, look } = value as Record<string, unknown>;

  return (
    skins[system].some(({ id }) => id === skin) &&
    skinLooks.includes(look as SkinLook)
  );
}

export function skinLocked(
  _skin: Skin,
  _plus: PlusState | undefined,
) {
  return false;
}

export function offeredSkins(
  system: System,
  _plus: PlusState | undefined,
) {
  return skins[system];
}

export function chosenSkin(
  system: System,
  _choice: SkinChoice,
  _plus: PlusState | undefined,
): Skin {
  return skins[system][0];
}

export function wallColour(skin: Skin, look: SkinLook) {
  return (look === "moulded" && skin.moulded.border) || skin.base;
}

export function skinLine(skin: Skin, look: SkinLook) {
  return `${skin.name} · ${lookNames[look]}`;
}
