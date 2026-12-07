import Image from "next/image";

import { cn } from "@/lib/utils";

import { TACHO_POSE_ALT, TACHO_SIZES, type TachoPose, type TachoSize } from "./poses";

type TachoProps = {
  pose?: TachoPose;
  size?: TachoSize;
  className?: string;
  /** Si es decorativa (hay texto al lado que ya lo explica), se oculta a lectores de pantalla. */
  decorative?: boolean;
  priority?: boolean;
};

/** La mascota. Uso: `<Tacho pose="celebra" size="md" />`. */
export function Tacho({
  pose = "contento",
  size = "md",
  className,
  decorative = false,
  priority = false,
}: TachoProps) {
  const px = TACHO_SIZES[size];
  return (
    <Image
      src={`/tacho/${pose}.svg`}
      alt={decorative ? "" : TACHO_POSE_ALT[pose]}
      aria-hidden={decorative || undefined}
      width={px}
      height={px}
      priority={priority}
      unoptimized
      draggable={false}
      data-pose={pose}
      className={cn("shrink-0 select-none", className)}
      style={{ width: px, height: px }}
    />
  );
}

/** Solo la cara de Tacho, para tamaños pequeños (barra lateral, avatares). */
export function TachoFace({
  size = "sm",
  className,
  decorative = false,
}: Pick<TachoProps, "size" | "className" | "decorative">) {
  const px = TACHO_SIZES[size];
  return (
    <Image
      src="/tacho/cara.svg"
      alt={decorative ? "" : "Cara de Tacho"}
      aria-hidden={decorative || undefined}
      width={px}
      height={px}
      unoptimized
      draggable={false}
      className={cn("shrink-0 select-none", className)}
      style={{ width: px, height: px }}
    />
  );
}
