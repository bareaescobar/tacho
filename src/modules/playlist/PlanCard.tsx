"use client";

import { ExternalLink, Music, X } from "lucide-react";
import { useState, useTransition } from "react";

import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { songSearchLinks, songService } from "@/lib/playlist";

import type { ModulePerson } from "../shared/types";
import { addSong, removeSong } from "./actions";
import type { SongView } from "./data";

export function PlaylistCard({
  planId,
  songs,
  people,
  canEdit,
  isOrganizer,
}: {
  planId: string;
  songs: SongView[];
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const undo = useUndoableDelete(setError);
  const me = people.find((p) => p.isMe)?.id ?? null;
  const nameOf = (id: string | null) =>
    id === me ? "Tú" : (people.find((p) => p.id === id)?.name ?? "Alguien");
  const visible = songs.filter((s) => !undo.hidden.has(s.id));

  return (
    <section
      id="playlist"
      aria-labelledby="playlist-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Music className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="playlist-title" className="font-semibold">
            Playlist
          </h3>
          <p className="text-sm text-muted-foreground">
            {visible.length ? `${visible.length} canciones` : "Todavía suena el silencio 🎶"}
          </p>
        </div>
      </header>

      {visible.length ? (
        <ol className="flex flex-col divide-y rounded-xl border" aria-label="Canciones">
          {visible.map((s, i) => {
            const links = songSearchLinks(s.title);
            const service = songService(s.url);
            return (
              <li key={s.id} className="flex items-center gap-2 p-2.5">
                <span className="w-5 text-right text-sm text-muted-foreground tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.title}</p>
                  <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    <span>{nameOf(s.addedBy)}</span>
                    {s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {service ?? "Escuchar"}
                      </a>
                    ) : (
                      <>
                        <a
                          href={links.spotify}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline-offset-2 hover:underline"
                        >
                          Spotify
                        </a>
                        <a
                          href={links.youtube}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline-offset-2 hover:underline"
                        >
                          YouTube
                        </a>
                      </>
                    )}
                  </p>
                </div>
                {canEdit && (s.addedBy === me || isOrganizer) ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Quitar ${s.title}`}
                    onClick={() => undo.remove(s.id, s.title, () => removeSong(planId, s.id))}
                  >
                    <X aria-hidden />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {canEdit ? (
        <form
          aria-label="Añadir canción"
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const r = await addSong(planId, title, url);
              setError(r.ok ? null : r.message);
              if (r.ok) {
                setTitle("");
                setUrl("");
              }
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="song-title">Canción</Label>
            <Input
              id="song-title"
              value={title}
              maxLength={120}
              placeholder="Sevilla tiene un color especial – Los del Río"
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Input
              aria-label="Enlace (opcional)"
              value={url}
              inputMode="url"
              placeholder="Enlace de Spotify o YouTube (opcional)"
              onChange={(e) => setUrl(e.target.value)}
            />
            <Button type="submit" disabled={pending || !title.trim()}>
              Añadir
            </Button>
          </div>
        </form>
      ) : null}
      {visible.length ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <ExternalLink className="size-3" aria-hidden /> Sin enlace, se busca en Spotify o YouTube.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
