/**
 * Recorta al centro y reduce una foto a un cuadrado WebP (por defecto 512 px)
 * en el navegador, para que el avatar pese poco antes de subirlo.
 */
export async function compressAvatar(file: File, size = 512, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const target = Math.min(size, side);

  const canvas = document.createElement("canvas");
  canvas.width = target;
  canvas.height = target;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, target, target);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (blob && blob.type === "image/webp") return blob;
  // Safari antiguo no exporta WebP: JPEG como alternativa.
  const jpeg = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!jpeg) throw new Error("No se pudo comprimir la imagen");
  return jpeg;
}
