"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { fitWithin, PHOTO_BUCKET, PHOTO_MAX_PER_UPLOAD, photoPath } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import { registerPhotos } from "@/server/photo-actions";

/** Reduce a 1600 px y pasa a WebP (o JPEG si el navegador no sabe). */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas sin contexto 2D");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await toBlob("image/webp", 0.82);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg", 0.85);
  if (!jpeg) throw new Error("No se pudo comprimir la imagen");
  return jpeg;
}

export function PhotoUploader({
  planId,
  userId,
  variant = "outline",
}: {
  planId: string;
  userId: string;
  variant?: "outline" | "default";
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: File[]) {
    setError(null);
    if (files.length > PHOTO_MAX_PER_UPLOAD) {
      setError(`Como mucho ${PHOTO_MAX_PER_UPLOAD} fotos cada vez.`);
      return;
    }
    const supabase = createClient();
    const paths: string[] = [];
    setProgress({ done: 0, total: files.length });
    try {
      for (const file of files) {
        const blob = await compress(file);
        const path = photoPath(planId, userId, crypto.randomUUID(), blob.type);
        const { error: upError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (upError) throw upError;
        paths.push(path);
        setProgress({ done: paths.length, total: files.length });
      }
      const r = await registerPhotos(planId, paths);
      if (!r.ok) setError(r.message);
    } catch (e) {
      console.error("[photos] Subida:", e);
      if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
      setError("Ojú, no se han podido subir las fotos. ¿Lo intentamos otra vez?");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label="Elegir fotos"
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])].filter((f) => f.type.startsWith("image/"));
          if (files.length) void upload(files);
        }}
      />
      <Button
        type="button"
        variant={variant}
        disabled={!!progress}
        onClick={() => input.current?.click()}
      >
        {progress ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
        {progress
          ? `Subiendo ${progress.done + 1 > progress.total ? progress.total : progress.done + 1} de ${progress.total}…`
          : "Subir fotos"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
