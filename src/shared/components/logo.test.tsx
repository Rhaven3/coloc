import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Logo from "#/shared/components/logo.tsx";

const image = (container: HTMLElement) => container.querySelector("img");
// Vite insère les petits SVG dans le code (data: URI) : on lit la couleur du fond dans l'image elle-même.
const background = (container: HTMLElement) =>
  /class=.bg.[^>]*fill=.(#[0-9a-f]{6})/.exec(decodeURIComponent(image(container)?.getAttribute("src") ?? ""))?.[1];

describe("Logo", () => {
  it("is decorative, the app name being written next to it", () => {
    const { container } = render(<Logo />);
    expect(image(container)).toHaveAttribute("alt", "");
  });

  it("shows the default logo, on an ink background", () => {
    const { container } = render(<Logo />);
    expect(background(container)).toBe("#161b25");
  });

  it("shows the dark variant on request, on a white background", () => {
    const { container } = render(<Logo variant="dark" />);
    expect(background(container)).toBe("#ffffff");
  });

  it("keeps its rounded corners next to the given classes", () => {
    const { container } = render(<Logo className="shadow-md" />);
    expect(image(container)).toHaveClass("rounded-xl", "shadow-md");
  });
});
