import { describe, expect, it } from "vitest";

import {
  buildFriends,
  canMerge,
  countDuplicates,
  friendsOutsideCrew,
  likelyDuplicates,
  mergeStep,
  toPickable,
  type Contact,
} from "@/lib/people/contacts";

const c = (id: string, name: string, extra: Partial<Contact> = {}): Contact => ({
  id,
  name,
  phone: null,
  linkedUserId: null,
  hidden: false,
  ...extra,
});

describe("buildFriends", () => {
  it("une contactos y gente con cuenta, sin duplicar los enlazados", () => {
    const friends = buildFriends(
      [c("1", "Tati", { linkedUserId: "u1", phone: "+34600111222" }), c("2", "Ana")],
      [
        { id: "u1", name: "Tatiana", avatarUrl: "a.png" },
        { id: "u2", name: "Bea", avatarUrl: null },
      ],
    );
    expect(friends.map((f) => f.name)).toEqual(["Ana", "Bea", "Tati"]);
    const tati = friends.find((f) => f.name === "Tati")!;
    expect(tati).toMatchObject({ avatarUrl: "a.png", userId: "u1", href: "/personas/u1" });
    expect(friends.find((f) => f.name === "Ana")!.href).toBe("/personas/contacto/2");
  });

  it("no enseña a quien he quitado, aunque tenga cuenta", () => {
    const friends = buildFriends(
      [c("1", "Tati", { linkedUserId: "u1", hidden: true })],
      [{ id: "u1", name: "Tatiana", avatarUrl: null }],
    );
    expect(friends).toEqual([]);
  });

  it("ordena sin importar tildes ni mayúsculas", () => {
    const names = buildFriends([c("1", "óscar"), c("2", "Nacho"), c("3", "alba")], []).map(
      (f) => f.name,
    );
    expect(names).toEqual(["alba", "Nacho", "óscar"]);
  });
});

describe("duplicados y fusión", () => {
  const all = buildFriends(
    [
      c("1", "Tati"),
      c("2", "Tatiana López", { phone: "+34600111222" }),
      c("3", "Ana", { phone: "+34600111222" }),
      c("4", "Pepe"),
    ],
    [
      { id: "u1", name: "Tatiana", avatarUrl: null },
      { id: "u2", name: "Tatiana", avatarUrl: null },
    ],
  );
  const by = (name: string) => all.filter((f) => f.name === name);

  it("sugiere mismo nombre (o el primer nombre) y mismo teléfono", () => {
    const tl = by("Tatiana López")[0];
    const dups = likelyDuplicates(tl, all).map((f) => f.name);
    expect(dups).toContain("Ana");
    expect(dups).toContain("Tatiana");
    expect(likelyDuplicates(by("Pepe")[0], all)).toEqual([]);
  });

  it("nunca fusiona dos personas con cuenta distintas", () => {
    const [a, b] = by("Tatiana");
    expect(canMerge(a, b)).toBe(false);
    expect(canMerge(by("Tati")[0], a)).toBe(true);
    expect(canMerge(a, a)).toBe(false);
  });

  it("cuenta los que tienen pareja sospechosa", () => {
    expect(countDuplicates(all)).toBeGreaterThanOrEqual(3);
  });
});

describe("mergeStep", () => {
  const all = buildFriends(
    [c("1", "Tati"), c("2", "Tatiana", { linkedUserId: "u1" }), c("3", "Tatu")],
    [
      { id: "u1", name: "Tatiana", avatarUrl: null },
      { id: "u9", name: "Bea", avatarUrl: null },
    ],
  );
  const get = (name: string) => all.find((f) => f.name === name)!;

  it("se queda la persona con cuenta", () => {
    expect(mergeStep(get("Tati"), get("Tatiana"))).toEqual({
      fromContactId: "1",
      into: { contactId: "2", userId: null },
    });
    expect(mergeStep(get("Tatiana"), get("Tati"))).toEqual({
      fromContactId: "1",
      into: { contactId: "2", userId: null },
    });
  });

  it("si la persona con cuenta no tiene contacto, se le asigna", () => {
    expect(mergeStep(get("Tati"), get("Bea"))).toEqual({
      fromContactId: "1",
      into: { contactId: null, userId: "u9" },
    });
    expect(mergeStep(get("Bea"), get("Tatu"))).toEqual({
      fromContactId: "3",
      into: { contactId: null, userId: "u9" },
    });
  });

  it("entre dos sin cuenta se queda la ficha que estoy viendo", () => {
    expect(mergeStep(get("Tati"), get("Tatu"))).toEqual({
      fromContactId: "3",
      into: { contactId: "1", userId: null },
    });
  });

  it("no fusiona dos personas con cuenta", () => {
    expect(mergeStep(get("Tatiana"), get("Bea"))).toBeNull();
  });
});

describe("cuadrillas con amigos", () => {
  const friends = buildFriends(
    [c("1", "Tati", { linkedUserId: "u1", phone: "+34600111222" }), c("2", "Ána"), c("3", "Luis")],
    [{ id: "u2", name: "Bea", avatarUrl: null }],
  );

  it("quita a quien ya es miembro o invitado (sin tildes ni mayúsculas)", () => {
    const out = friendsOutsideCrew(friends, ["u1"], ["ana"]);
    expect(out.map((f) => f.name)).toEqual(["Bea", "Luis"]);
  });

  it("toPickable no expone el teléfono, solo si lo tiene", () => {
    const tati = toPickable(friends.find((f) => f.name === "Tati")!);
    expect(tati).toEqual({
      key: "c:1",
      name: "Tati",
      avatarUrl: null,
      contactId: "1",
      userId: "u1",
      hasPhone: true,
    });
    expect("phone" in tati).toBe(false);
  });
});
