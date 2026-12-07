import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";

import { Tacho } from "@/components/tacho/Tacho";
import { TachoSays } from "@/components/tacho/TachoSays";
import { TACHO_POSES } from "@/components/tacho/poses";

describe("<Tacho />", () => {
  it.each(TACHO_POSES)("la pose %s tiene su SVG en public/tacho", (pose) => {
    expect(existsSync(path.join(process.cwd(), "public", "tacho", `${pose}.svg`))).toBe(true);
  });

  it("existe la cara para tamaños pequeños", () => {
    expect(existsSync(path.join(process.cwd(), "public", "tacho", "cara.svg"))).toBe(true);
  });

  it("pinta la pose pedida con texto alternativo", () => {
    render(<Tacho pose="celebra" size="md" />);
    const img = screen.getByRole("img", { name: "Tacho celebrando con confeti" });
    expect(img).toHaveAttribute("src", "/tacho/celebra.svg");
    expect(img).toHaveAttribute("width", "96");
  });

  it("si es decorativa, se oculta a los lectores de pantalla", () => {
    const { container } = render(<Tacho pose="saluda" decorative />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("aria-hidden", "true");
  });
});

describe("<TachoSays />", () => {
  it("muestra el bocadillo y la acción", () => {
    render(
      <TachoSays pose="duerme" action={<button type="button">Nuevo plan</button>}>
        Aquí no hay ni un plan
      </TachoSays>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Aquí no hay ni un plan");
    expect(screen.getByRole("button", { name: "Nuevo plan" })).toBeInTheDocument();
  });
});
