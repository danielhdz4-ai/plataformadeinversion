"use client";

import { useRef, useState } from "react";
import { UserAvatar } from "@/components/app/UserAvatar";
import { NoticeBar, type Notice } from "@/components/settings/ui";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 8 * 1024 * 1024;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen."));
    };
    img.src = url;
  });
}

/** Recorte cuadrado centrado y reescalado: la foto pesa pocos KB. */
async function squareBlob(img: HTMLImageElement, size: number, quality: number): Promise<Blob> {
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no puede procesar la imagen.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la imagen."))), "image/jpeg", quality)
  );
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("No se pudo leer la imagen."));
    r.readAsDataURL(blob);
  });
}

export function AvatarUploader({
  userId,
  name,
  email,
  url,
}: {
  userId: string;
  name: string;
  email: string | null;
  url: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [preview, setPreview] = useState<string | null | undefined>(undefined);
  const shown = preview === undefined ? url : preview;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    if (!file.type.startsWith("image/")) {
      setNotice({ tone: "error", text: "Elige un archivo de imagen (JPG, PNG o WebP)." });
      return;
    }
    if (file.size > MAX_BYTES) {
      setNotice({ tone: "error", text: "La imagen supera los 8 MB." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const img = await loadImage(file);
      const big = await squareBlob(img, 384, 0.86);
      let avatarUrl: string;
      const path = `${userId}/avatar.jpg`;
      const up = await supabase.storage.from("avatars").upload(path, big, {
        upsert: true,
        contentType: "image/jpeg",
        cacheControl: "3600",
      });
      if (!up.error) {
        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
      } else {
        const small = await squareBlob(img, 96, 0.72);
        avatarUrl = await blobToDataUrl(small);
      }
      const { error } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
      if (error) throw new Error("No se pudo guardar la foto. Inténtalo de nuevo.");
      setPreview(avatarUrl);
      setNotice({ tone: "ok", text: "Foto de cuenta actualizada." });
    } catch (e) {
      setNotice({ tone: "error", text: e instanceof Error ? e.message : "No se pudo subir la foto." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setNotice(null);
    try {
      const supabase = createClient();
      await supabase.storage.from("avatars").remove([`${userId}/avatar.jpg`]);
      const { error } = await supabase.auth.updateUser({ data: { avatar_url: null, picture: null } });
      if (error) throw new Error("No se pudo quitar la foto.");
      setPreview(null);
      setNotice({ tone: "ok", text: "Foto eliminada." });
    } catch (e) {
      setNotice({ tone: "error", text: e instanceof Error ? e.message : "No se pudo quitar la foto." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <UserAvatar name={name} email={email} url={shown} size={88} />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="btn btn-secondary">
            {busy ? "Procesando…" : shown ? "Cambiar foto" : "Subir foto"}
          </button>
          {shown && (
            <button type="button" onClick={remove} disabled={busy} className="btn btn-ghost">
              Quitar
            </button>
          )}
        </div>
        <p className="text-[11px] text-ink-muted">JPG, PNG o WebP. Se recorta en cuadrado automáticamente.</p>
        <NoticeBar notice={notice} />
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Seleccionar foto de cuenta"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
    </div>
  );
}
