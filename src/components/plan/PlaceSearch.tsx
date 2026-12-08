"use client";

import { Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAP_SEARCH_BIAS } from "@/config/app";
import {
  OSM_ATTRIBUTION,
  parsePhotonResponse,
  photonSearchUrl,
  type PlaceSuggestion,
} from "@/lib/maps/photon";
import { cn } from "@/lib/utils";

type Status = "idle" | "loading" | "done" | "error";

/** Buscador de sitios con sugerencias (OpenStreetMap vía Photon). */
export function PlaceSearch({ onSelect }: { onSelect: (s: PlaceSuggestion) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const skipNext = useRef(false);

  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const url = photonSearchUrl(query, { bias: MAP_SEARCH_BIAS });
    if (!url) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- vaciar resultados al borrar la búsqueda
      setResults([]);
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list = parsePhotonResponse(await res.json());
        setResults(list);
        setActive(list.length ? 0 : -1);
        setOpen(true);
        setStatus("done");
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        console.error("[places] Búsqueda de sitios:", error);
        setStatus("error");
        setOpen(true);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function choose(s: PlaceSuggestion) {
    onSelect(s);
    skipNext.current = true;
    setQuery(s.name);
    setOpen(false);
  }

  const showList = open && query.trim().length >= 3;

  return (
    <div className="relative flex flex-col gap-2">
      <Label htmlFor="place-search">
        <Search className="size-4" aria-hidden />
        Busca el sitio
      </Label>
      <div className="relative">
        <Input
          id="place-search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && showList ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder="Bar, restaurante, calle…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!showList || results.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % results.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              choose(results[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="pr-10"
        />
        {status === "loading" ? (
          <Loader2
            className="absolute top-1/2 right-3 size-5 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-label="Buscando"
          />
        ) : null}
      </div>

      {showList ? (
        <div className="absolute top-full right-0 left-0 z-30 mt-1 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lg">
          {status === "error" ? (
            <p className="p-4 text-sm text-muted-foreground">
              No hemos podido buscar. Escribe el nombre y la dirección abajo.
            </p>
          ) : status === "done" && results.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Sin resultados. Escribe el nombre y la dirección abajo.
            </p>
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label="Sitios encontrados"
              className="max-h-80 overflow-y-auto py-1"
            >
              {results.map((s, i) => (
                <li
                  key={s.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-start gap-3 px-4 py-2",
                    i === active && "bg-secondary",
                  )}
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{s.name}</span>
                    {s.address ? (
                      <span className="truncate text-xs text-muted-foreground">{s.address}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t px-4 py-1.5 text-right text-[0.7rem] text-muted-foreground">
            {OSM_ATTRIBUTION}
          </p>
        </div>
      ) : null}
    </div>
  );
}
