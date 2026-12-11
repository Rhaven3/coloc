import { render, screen } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import CustomErrorComponent from "#/shared/components/error.tsx";
import { Route as RootRoute } from "#/routes/__root.tsx";

describe("CustomErrorComponent", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows a French message and a retry button when a page fails to render", async () => {
    // l'erreur est attendue : React et le composant la journalisent
    vi.spyOn(console, "error").mockImplementation(() => {});
    const routeTree = createRootRoute({
      component: () => {
        throw new Error("boum");
      },
      errorComponent: CustomErrorComponent,
    });
    const router = createRouter({ routeTree, history: createMemoryHistory() });

    render(<RouterProvider router={router} />);

    expect(await screen.findByRole("heading", { name: "Une erreur est survenue" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Accueil" })).toHaveAttribute("href", "/");
  });

  it("is the error page of the root route", () => {
    expect(RootRoute.options.errorComponent).toBe(CustomErrorComponent);
  });
});
