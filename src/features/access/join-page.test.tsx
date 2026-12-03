import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import JoinPage from "#/features/access/join-page.tsx";
import { accessService } from "#/features/access/access-service.ts";

vi.mock("#/features/access/access-service.ts", () => ({
  accessService: { join: vi.fn() },
}));

const join = vi.mocked(accessService.join);

describe("JoinPage", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("shows an error when the code is wrong", async () => {
    join.mockResolvedValue("invalid-code");
    render(<JoinPage />);

    await userEvent.type(screen.getByRole("textbox"), "faux");
    await userEvent.click(screen.getByRole("button", { name: "Rejoindre" }));

    expect(join).toHaveBeenCalledWith("faux");
    expect(await screen.findByRole("alert")).toHaveTextContent("Ce code n'est pas celui de la coloc");
  });

  it("extracts the code from a pasted invitation link", async () => {
    join.mockResolvedValue("invalid-code");
    render(<JoinPage />);

    await userEvent.type(screen.getByRole("textbox"), "https://coloc.example/join#k3Jt9qLw");
    await userEvent.click(screen.getByRole("button", { name: "Rejoindre" }));

    expect(join).toHaveBeenCalledWith("k3Jt9qLw");
  });

  it("joins with the code of the link and removes it from the address bar", async () => {
    join.mockResolvedValue("invalid-code");
    window.history.replaceState(null, "", "/join#coloc");

    render(<JoinPage />);

    expect(join).toHaveBeenCalledWith("coloc");
    expect(window.location.hash).toBe("");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("disables the button while the field is empty", () => {
    render(<JoinPage />);

    expect(screen.getByRole("button", { name: "Rejoindre" })).toBeDisabled();
  });
});
