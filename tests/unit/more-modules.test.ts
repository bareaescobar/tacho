import { describe, expect, it } from "vitest";

import { capsulePresets, capsuleState } from "@/lib/capsule";
import { normalizeSongUrl, songSearchLinks, songService } from "@/lib/playlist";
import { porraWinners } from "@/lib/porras";
import { nextRound, roundCounts } from "@/lib/rounds";

describe("playlist", () => {
  it("enlaces de búsqueda", () => {
    expect(songSearchLinks("Sevilla tiene un color especial")).toEqual({
      spotify: "https://open.spotify.com/search/Sevilla%20tiene%20un%20color%20especial",
      youtube:
        "https://www.youtube.com/results?search_query=Sevilla%20tiene%20un%20color%20especial",
    });
  });
  it("normaliza enlaces", () => {
    expect(normalizeSongUrl("open.spotify.com/track/1")).toBe("https://open.spotify.com/track/1");
    expect(normalizeSongUrl("http://youtu.be/x")).toBe("https://youtu.be/x");
    expect(normalizeSongUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeSongUrl("  ")).toBeNull();
  });
  it("reconoce el servicio", () => {
    expect(songService("https://open.spotify.com/track/1")).toBe("Spotify");
    expect(songService("https://www.youtube.com/watch?v=1")).toBe("YouTube");
    expect(songService("https://youtu.be/1")).toBe("YouTube");
    expect(songService("https://example.com")).toBeNull();
    expect(songService(null)).toBeNull();
  });
});

describe("porras", () => {
  const g = (participantId: string, guess: string) => ({ participantId, guess });
  it("números: el más cercano, con empates", () => {
    expect(porraWinners([g("a", "3"), g("b", "5"), g("c", "7")], "6")).toEqual(["b", "c"]);
    expect(porraWinners([g("a", "2,5"), g("b", "4")], "2")).toEqual(["a"]);
  });
  it("horas", () => {
    expect(porraWinners([g("a", "21:30"), g("b", "22:10")], "22:00")).toEqual(["b"]);
  });
  it("texto o marcador: hay que clavarlo", () => {
    expect(porraWinners([g("a", "2-1"), g("b", "2 - 1"), g("c", "1-1")], "2-1")).toEqual([
      "a",
      "b",
    ]);
    expect(porraWinners([g("a", "Edu"), g("b", "Ana")], "edú")).toEqual(["a"]);
    expect(porraWinners([g("a", "x")], "y")).toEqual([]);
  });
});

describe("rondas", () => {
  const people = [
    { id: "a", name: "Ana" },
    { id: "b", name: "Luis" },
    { id: "c", name: "Eva" },
  ];
  it("empieza por el primero", () => {
    expect(nextRound(people, [])?.id).toBe("a");
  });
  it("le toca a quien menos ha pagado", () => {
    const rounds = [
      { paidBy: "a", createdAt: "1" },
      { paidBy: "b", createdAt: "2" },
    ];
    expect(nextRound(people, rounds)?.id).toBe("c");
    expect(roundCounts(rounds).get("a")).toBe(1);
  });
  it("con empate, quien hace más que no paga", () => {
    const rounds = [
      { paidBy: "b", createdAt: "1" },
      { paidBy: "a", createdAt: "2" },
      { paidBy: "c", createdAt: "3" },
    ];
    expect(nextRound(people, rounds)?.id).toBe("b");
  });
  it("sin gente, nadie", () => {
    expect(nextRound([], [])).toBeNull();
  });
});

describe("cápsula", () => {
  const now = new Date("2026-12-28T10:00:00Z");
  it("estado", () => {
    expect(capsuleState(null, now)).toBe("unset");
    expect(capsuleState("2027-06-28T10:00:00Z", now)).toBe("sealed");
    expect(capsuleState("2026-12-01T10:00:00Z", now)).toBe("open");
  });
  it("atajos", () => {
    expect(capsulePresets(now).map((p) => p.date)).toEqual([
      "2027-06-28",
      "2027-12-28",
      "2031-12-28",
    ]);
  });
});
