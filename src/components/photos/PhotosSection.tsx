import { Camera } from "lucide-react";

import { TachoSays } from "@/components/tacho/TachoSays";
import { getPlanPhotos } from "@/server/photos";
import { sayLine } from "@/server/voice";

import { PhotoGallery } from "./PhotoGallery";
import { PhotoUploader } from "./PhotoUploader";

/** Álbum del plan (PLAN.md §6.12): visible siempre, destacado al terminar. */
export async function PhotosSection({
  planId,
  myUserId,
  isOrganizer,
  canUpload,
  highlight = false,
  hideWhenEmpty = false,
}: {
  planId: string;
  myUserId: string | null;
  isOrganizer: boolean;
  canUpload: boolean;
  highlight?: boolean;
  /** Sin fotos, no ocupa sitio (se añade desde «Añadir al plan»). */
  hideWhenEmpty?: boolean;
}) {
  const photos = await getPlanPhotos(planId);
  if (hideWhenEmpty && photos.length === 0) return null;
  return (
    <section
      id="fotos"
      aria-labelledby="photos-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Camera className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="photos-title" className="font-bold">
            Fotos
          </h2>
          <p className="text-xs text-muted-foreground">
            {photos.length === 0
              ? "Ninguna todavía"
              : photos.length === 1
                ? "1 foto"
                : `${photos.length} fotos`}
          </p>
        </div>
      </header>

      {photos.length ? (
        <PhotoGallery
          planId={planId}
          photos={photos}
          myUserId={myUserId}
          isOrganizer={isOrganizer}
          large={highlight}
        />
      ) : highlight ? (
        <TachoSays pose="foto" size="sm">
          {await sayLine("emptyPhotos")}
        </TachoSays>
      ) : (
        <p className="text-sm text-muted-foreground">{await sayLine("emptyPhotos")}</p>
      )}

      {canUpload && myUserId ? (
        <PhotoUploader
          planId={planId}
          userId={myUserId}
          variant={highlight ? "default" : "outline"}
        />
      ) : null}
    </section>
  );
}
