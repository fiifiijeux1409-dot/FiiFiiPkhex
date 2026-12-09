
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowLeftRight } from "lucide-react";
import { cn } from "cn";
import { useBack } from "@/back/back";
import { ScreenHeader } from "@/plugin-kit/ScreenHeader";
import { Button } from "@/components/ui/button";
import { useHaptics } from "@/haptics/haptics";
import { usePreferences } from "@/preferences/preferences";
import type { Frame } from "@/screen";
import { dualScreens } from "@/screens";
import { lookVariables, type LookVariables } from "@/skin-look/skinLook";
import { PlasticPhoto } from "@/skin-plastic/SkinPlastic";
import { chosenSkin, skinLooks, lookNames, wallColour, type Skin, type SkinLook } from "@/skins";
import { handheld, systemNames, type System } from "@/systems";
import { controlsLift } from "@/touch-controls/controlsLift";
import { padScale } from "@/touch-controls/padScale";
import { StillTouchControls } from "@/touch-controls/TouchControls";
import { darkFrame } from "./previewFrame";
import { PreviewScreen } from "./PreviewScreen";

function usePortraitSize() {
  const measure = () => ({
    width: Math.min(innerWidth, innerHeight),
    height: Math.max(innerWidth, innerHeight),
  });

  const [size, setSize] = useState(measure);

  useEffect(() => {
    const resize = () => setSize(measure());
    addEventListener("resize", resize);
    return () => removeEventListener("resize", resize);
  }, []);

  return size;
}

function useFit(stage: { width: number; height: number }) {
  const [room, setRoom] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setRoom({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    const element = document.getElementById("skin-preview-slot");
    if (element) observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return Math.max(
    0,
    Math.min(room.width / stage.width, room.height / stage.height),
  );
}

function Plastic({ skin }: { skin: Skin }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10"
      style={{ backgroundColor: skin.base }}
    >
      <PlasticPhoto image={skin.image} />
    </div>
  );
}

type PickerProps = {
  system: System;
  frame?: Frame;
  game?: string;
  onClose(): void;
};

export function SkinPicker({
  system,
  frame,
  game = systemNames[system],
  onClose,
}: PickerProps) {
  const { preferences, chooseSkin } = usePreferences();
  const { tap } = useHaptics();

  const saved = preferences.skins[system];
  const skin = chosenSkin(system, saved, undefined);

  const [look, setLook] = useState<SkinLook>(saved.look);
  const [saving, setSaving] = useState(false);

  useBack(onClose);

  const stage = usePortraitSize();
  const scale = useFit(stage);
  const display = handheld[system]!;
  const dual = !!dualScreens[system];

  const shownFrame = useMemo(
    () => frame ?? darkFrame(system),
    [frame, system],
  );

  const variables: LookVariables = lookVariables(skin, look);
  const wall = wallColour(skin, look);
  const pad = padScale(stage.width, stage.height);

  const inUse = saved.skin === skin.id && saved.look === look;

  const selectLook = (next: SkinLook) => {
    if (next === look) return;
    tap();
    setLook(next);
  };

  const applySkin = async () => {
    setSaving(true);

    try {
      await chooseSkin(system, {
        skin: skin.id,
        look,
      });
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background px-safe pb-safe">
      <ScreenHeader
        title={`${systemNames[system]} — Apparence`}
        onClose={onClose}
        className="border-transparent"
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 px-4 pt-3 pb-5">
        <div
          role="radiogroup"
          aria-label="Finition de la coque"
          className="relative mx-auto grid h-13 w-58 grid-cols-2 rounded-full bg-muted p-1"
        >
          {skinLooks.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={option === look}
              className={cn(
                "rounded-full text-sm font-medium transition-colors",
                option === look
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
              onClick={() => selectLook(option)}
            >
              {lookNames[option]}
            </button>
          ))}
        </div>

        <div
          id="skin-preview-slot"
          className="flex min-h-0 flex-1 items-center justify-center"
        >
          <div
            className="relative overflow-hidden rounded-xl shadow-lg ring-1 ring-foreground/10"
            style={{
              width: stage.width * scale,
              height: stage.height * scale,
            }}
          >
            <div
              data-portrait
              data-skin
              className="absolute top-0 left-0 isolate flex origin-top-left flex-col"
              style={{
                width: stage.width,
                height: stage.height,
                transform: `scale(${scale})`,
                ...(variables as CSSProperties),
                "--skin-screen-radius": `${display.radiusDp}px`,
              } as CSSProperties}
            >
              <Plastic skin={skin} />

              <ScreenHeader
                title={game}
                onBack={() => {}}
                className="border-transparent bg-transparent"
              >
                {dual && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Permuter les écrans"
                  >
                    <ArrowLeftRight />
                  </Button>
                )}
              </ScreenHeader>

              <div className="flex min-h-0 flex-1 flex-col">
                <PreviewScreen
                  system={system}
                  frame={shownFrame}
                  wall={wall}
                  className={cn(
                    "px-6 pt-6",
                    dual ? "pb-6" : "pb-14",
                  )}
                >
                  {!dual && (
                    <span
                      aria-hidden
                      className="absolute top-full left-0.5 mt-6 font-pixel text-[17px] font-semibold tracking-[0.04em] text-(--skin-wordmark)"
                    >
                      FiiFiiMon
                    </span>
                  )}
                </PreviewScreen>

                <StillTouchControls
                  system={system}
                  scale={pad}
                  lift={controlsLift(0, pad)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-lg font-semibold">{skin.name}</div>
          <div className="text-sm text-muted-foreground">
            Une apparence unique pour cette console
          </div>
        </div>

        <Button
          size="lg"
          className="w-full"
          disabled={inUse || saving}
          onClick={() => void applySkin()}
        >
          {saving
            ? "Enregistrement…"
            : inUse
              ? "Apparence déjà utilisée"
              : "Utiliser cette apparence"}
        </Button>
      </div>
    </div>
  );
}
