import { describe, expect, it } from "vitest";

import { isGoogleMapsUrl, mapLinks, parseMapsUrl, placeQuery } from "@/lib/maps";

describe("mapLinks", () => {
  it("con nombre y dirección usa búsqueda universal", () => {
    const links = mapLinks({ name: "Bar La Taberna", address: "Calle Betis 12, Sevilla" });
    const q = encodeURIComponent("Bar La Taberna, Calle Betis 12, Sevilla");
    expect(links.google).toBe(`https://www.google.com/maps/search/?api=1&query=${q}`);
    expect(links.apple).toBe(`https://maps.apple.com/?q=${q}`);
    expect(links.waze).toBe(`https://waze.com/ul?q=${q}&navigate=yes`);
  });
  it("con coordenadas usa ll en Waze y Apple", () => {
    const links = mapLinks({ name: "Pista 3", lat: 37.38, lng: -5.99 });
    expect(links.waze).toBe("https://waze.com/ul?ll=37.38%2C-5.99&navigate=yes");
    expect(links.apple).toBe("https://maps.apple.com/?ll=37.38,-5.99&q=Pista%203");
  });
  it("si se pegó un enlace de Google, Google abre ese enlace", () => {
    const url = "https://maps.app.goo.gl/AbC123";
    expect(mapLinks({ name: "X", mapsUrl: url }).google).toBe(url);
  });
  it("placeQuery ignora vacíos", () => {
    expect(placeQuery({ name: " Casa ", address: "" })).toBe("Casa");
  });
});

describe("parseMapsUrl", () => {
  it("Google /place/ con coordenadas exactas", () => {
    const r = parseMapsUrl(
      "https://www.google.com/maps/place/Bar+La+Taberna/@37.3800,-6.0000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d37.3826!4d-5.9963",
    )!;
    expect(r).toMatchObject({
      provider: "google",
      name: "Bar La Taberna",
      lat: 37.3826,
      lng: -5.9963,
    });
  });
  it("Google con nombre y dirección en el texto", () => {
    const r = parseMapsUrl(
      "https://www.google.com/maps/place/Bar+La+Taberna,+Calle+Betis+12,+Sevilla/",
    )!;
    expect(r).toMatchObject({
      name: "Bar La Taberna",
      address: "Calle Betis 12, Sevilla",
      lat: null,
    });
  });
  it("Google ?q= con coordenadas o texto", () => {
    expect(parseMapsUrl("https://maps.google.com/?q=37.38,-5.99")).toMatchObject({
      lat: 37.38,
      lng: -5.99,
      name: null,
    });
    expect(
      parseMapsUrl("https://www.google.com/maps/search/?api=1&query=Parque+de+Mar%C3%ADa+Luisa"),
    ).toMatchObject({
      name: "Parque de María Luisa",
    });
  });
  it("enlace corto: solo la URL", () => {
    expect(parseMapsUrl("https://maps.app.goo.gl/AbC123")).toMatchObject({
      provider: "google",
      name: null,
      lat: null,
    });
  });
  it("Apple Maps", () => {
    expect(parseMapsUrl("https://maps.apple.com/?ll=37.38,-5.99&q=Triana")).toMatchObject({
      provider: "apple",
      name: "Triana",
      lat: 37.38,
      lng: -5.99,
    });
  });
  it("rechaza lo que no es http(s)", () => {
    expect(parseMapsUrl("javascript:alert(1)")).toBeNull();
    expect(parseMapsUrl("no es un enlace")).toBeNull();
    expect(isGoogleMapsUrl("https://evil.example.com/maps")).toBe(false);
  });
});

import { placeFormSchema } from "@/lib/plans/place-schema";

describe("formulario de lugar", () => {
  it("normaliza y valida", () => {
    const v = placeFormSchema.parse({
      name: "  Bar  Paco ",
      address: "",
      lat: "37.38",
      lng: "-5.99",
      mapsUrl: "https://maps.app.goo.gl/x",
    });
    expect(v).toMatchObject({
      name: "Bar Paco",
      address: null,
      lat: 37.38,
      lng: -5.99,
      kind: "venue",
      mapsUrl: "https://maps.app.goo.gl/x",
    });
  });
  it("coordenadas a medias o fuera de rango se descartan", () => {
    expect(placeFormSchema.parse({ name: "X", lat: "37", lng: "" })).toMatchObject({
      lat: null,
      lng: null,
    });
    expect(placeFormSchema.parse({ name: "X", lat: "137", lng: "5" })).toMatchObject({
      lat: null,
      lng: null,
    });
  });
  it("errores", () => {
    expect(placeFormSchema.safeParse({ name: "" }).success).toBe(false);
    expect(placeFormSchema.safeParse({ name: "X", mapsUrl: "javascript:alert(1)" }).success).toBe(
      false,
    );
  });
});
