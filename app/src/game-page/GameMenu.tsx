
import { useEffect, useState } from "react";
import { Ellipsis } from "lucide-react";
import { BoxArtSheet } from "@/box-art/BoxArtSheet";
import { Toast, useToast } from "@/components/Toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isUnavailable, useGameArt, type GameArtStatus } from "@/game-art/gameArt";
import { useImportFiles } from "@/import/importFiles";
import type { Game } from "@/library/scan";
import { PatchRomDialog, usePatchRom } from "@/patch-rom/patchRom";
import type { PatchedFrom } from "@/preferences/gameSettings";

// Reste monté lorsque le menu se ferme afin que l'importation puisse traiter les autres fichiers sélectionnés.
function UpdateInstaller({ requests, onDone }: { requests: number; onDone(message: string): void }) {
  const { importFiles, dialogs } = useImportFiles(onDone, { takesOpened: false });
  useEffect(() => {
    if (requests) void importFiles();
  }, [requests]);
  return dialogs;
}

export function GameMenu({
  folder,
  game,
  deletesEverywhere,
  onChangeFormat,
  onExportSave,
  onBackups,
  onPatched,
  onUpdated,
  onRemove,
  onDelete,
}: {
  folder: string;
  game: Game;
  deletesEverywhere: boolean;
  onChangeFormat?(): void;
  onExportSave?(): void;
  onBackups?(): void;
  onPatched?(game: Game): void;
  onUpdated?(): void;
  onRemove?(): Promise<void>;
  onDelete(): Promise<void>;
}) {
  const { path } = game;
  const gameArt = useGameArt();
  const patchRom = usePatchRom();
  const [status, setStatus] = useState<GameArtStatus | null>();
  const [patchedFrom, setPatchedFrom] = useState<PatchedFrom | null>();
  const [menuOpens, setMenuOpens] = useState(0);
  const [patching, setPatching] = useState(false);
  const [patchOpens, setPatchOpens] = useState(0);
  const [changingBoxArt, setChangingBoxArt] = useState(false);
  const [boxArtOpens, setBoxArtOpens] = useState(0);
  const [toast, setToast] = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updateRequests, setUpdateRequests] = useState(0);
  const cloudOnly = !!game.cloudOnly;
  const takesUpdates = game.system === "3ds" && !cloudOnly;

  useEffect(() => {
    if (cloudOnly) return;
    let current = true;
    gameArt.status(path).then(
      (status) => current && setStatus(status),
      () => {},
    );
    patchRom.patchedFrom(path).then(
      (from) => current && setPatchedFrom(from),
      () => {},
    );
    return () => {
      current = false;
    };
  }, [gameArt, patchRom, path, menuOpens, cloudOnly]);

  const reextract = async () => {
    try {
      await gameArt.reextract(folder, path);
      setStatus(null);
      setToast("Extraction des illustrations du jeu relancée");
    } catch (reason) {
      setToast(String(reason));
    }
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (reason) {
      setToast(String(reason));
    } finally {
      setBusy(false);
    }
  };

  const openPatching = () => {
    setPatchOpens((opens) => opens + 1);
    setPatching(true);
  };

  const openBoxArt = () => {
    setBoxArtOpens((opens) => opens + 1);
    setChangingBoxArt(true);
  };

  return (
    <>
      <DropdownMenu onOpenChange={(open) => open && setMenuOpens((opens) => opens + 1)}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Plus d'options" className="hover:bg-white/15 hover:text-white">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {patchedFrom && (
            <DropdownMenuLabel className="max-w-56 font-normal break-words">
              Modifié à partir de {patchedFrom.build} avec {patchedFrom.patch}
            </DropdownMenuLabel>
          )}
          {isUnavailable(status) && (
            <DropdownMenuLabel className="max-w-56 font-normal">
              Les illustrations ne sont pas disponibles pour cette ROM
            </DropdownMenuLabel>
          )}
          {!cloudOnly && (
            <>
              <DropdownMenuItem onSelect={openBoxArt}>Modifier la jaquette</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void reextract()}>Extraire à nouveau les illustrations</DropdownMenuItem>
              {onExportSave && <DropdownMenuItem onSelect={onExportSave}>Exporter la sauvegarde</DropdownMenuItem>}
              {onBackups && <DropdownMenuItem onSelect={onBackups}>Copies de sauvegarde</DropdownMenuItem>}
              {onChangeFormat && <DropdownMenuItem onSelect={onChangeFormat}>Changer le format de sauvegarde</DropdownMenuItem>}
              <DropdownMenuItem onSelect={openPatching}>Appliquer un patch à la ROM…</DropdownMenuItem>
              {takesUpdates && (
                <DropdownMenuItem onSelect={() => setUpdateRequests((requests) => requests + 1)}>Installer une mise à jour…</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
            </>
          )}
          {onRemove && !cloudOnly && (
            <DropdownMenuItem disabled={busy} onSelect={() => void run(onRemove)}>
              Retirer de cet appareil
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" disabled={busy} onSelect={() => setConfirmingDelete(true)}>
            Supprimer…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer {game.name} ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletesEverywhere
                ? "Cette action supprime la ROM, sa sauvegarde, ses états et ses copies de sauvegarde de tous vos appareils. Elle est irréversible."
                : "Cette action supprime la ROM, sa sauvegarde, ses états et ses copies de sauvegarde de cet appareil. Elle est irréversible."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void run(onDelete)}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {patchOpens > 0 && (
        <PatchRomDialog
          key={patchOpens}
          open={patching}
          folder={folder}
          game={game}
          onClose={() => setPatching(false)}
          onCreated={(created) => {
            setPatching(false);
            onPatched?.(created);
          }}
        />
      )}
      {boxArtOpens > 0 && (
        <BoxArtSheet
          key={boxArtOpens}
          open={changingBoxArt}
          game={game}
          onClose={() => setChangingBoxArt(false)}
          onChanged={() => {
            setChangingBoxArt(false);
            setToast("Jaquette modifiée");
          }}
        />
      )}
      {takesUpdates && (
        <UpdateInstaller
          requests={updateRequests}
          onDone={(message) => {
            setToast(message);
            onUpdated?.();
          }}
        />
      )}
      <Toast>{toast}</Toast>
    </>
  );
}
