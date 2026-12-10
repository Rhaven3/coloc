import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InstallPromptBanner from "#/features/install/install-prompt-banner.tsx";

const iPhone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";

/** L'événement que Chrome et Edge envoient quand l'appli peut être installée. */
function installEvent(outcome: "accepted" | "dismissed" = "accepted") {
  return Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => undefined),
    userChoice: Promise.resolve({ outcome, platform: "web" }),
  });
}

function fire<TEvent extends Event>(event: TEvent): TEvent {
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

function runningStandalone(standalone: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: standalone && query === "(display-mode: standalone)" })),
  );
}

describe("InstallPromptBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    runningStandalone(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows nothing until the browser offers the installation", () => {
    render(<InstallPromptBanner />);

    expect(screen.queryByRole("region", { name: /Installer Coloc/ })).not.toBeInTheDocument();
  });

  it("replaces the browser's own banner with an install button that opens the browser's install dialog", async () => {
    render(<InstallPromptBanner />);
    const event = fire(installEvent());

    expect(event.defaultPrevented).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Installer" }));

    expect(event.prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("treats closing the browser's install dialog like « Plus tard »", async () => {
    const { unmount } = render(<InstallPromptBanner />);
    fire(installEvent("dismissed"));
    await userEvent.click(screen.getByRole("button", { name: "Installer" }));

    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
    unmount();
    render(<InstallPromptBanner />);
    fire(installEvent());
    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("hides the prompt once the app is installed", () => {
    render(<InstallPromptBanner />);
    fire(installEvent());

    fire(new Event("appinstalled"));

    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("shows nothing when the app is already installed", () => {
    runningStandalone(true);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);
    render(<InstallPromptBanner />);
    fire(installEvent());

    expect(screen.queryByRole("region", { name: /Installer Coloc/ })).not.toBeInTheDocument();
  });

  it("explains the Share menu on an iPhone, where no install button is possible", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);
    render(<InstallPromptBanner />);

    expect(screen.getByRole("region", { name: /Installer Coloc/ })).toHaveTextContent(
      "Touchez Partager, puis « Sur l'écran d'accueil »",
    );
    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("tells iPhone users that installing the app is what enables notifications", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);
    render(<InstallPromptBanner />);

    expect(screen.getByRole("region", { name: /Installer Coloc/ })).toHaveTextContent(
      "Sur iPhone et iPad, c'est nécessaire pour recevoir les notifications.",
    );
  });

  it("does not tie notifications to installing where a browser tab can receive them", () => {
    render(<InstallPromptBanner />);
    fire(installEvent());

    expect(screen.getByRole("region", { name: /Installer Coloc/ })).not.toHaveTextContent(/notifications/);
  });

  it("does not show the prompt again after « Plus tard », even after a reload", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);
    const { unmount } = render(<InstallPromptBanner />);

    await userEvent.click(screen.getByRole("button", { name: "Plus tard" }));

    expect(screen.queryByRole("region", { name: /Installer Coloc/ })).not.toBeInTheDocument();
    unmount();
    render(<InstallPromptBanner />);
    expect(screen.queryByRole("region", { name: /Installer Coloc/ })).not.toBeInTheDocument();
  });

  it("keeps blocking the browser's banner while the prompt is snoozed", async () => {
    const { unmount } = render(<InstallPromptBanner />);
    fire(installEvent());
    await userEvent.click(screen.getByRole("button", { name: "Plus tard" }));
    unmount();

    render(<InstallPromptBanner />);
    const event = fire(installEvent());

    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("blocks the browser's banner but shows nothing where it is hidden (/join)", () => {
    render(<InstallPromptBanner hidden />);
    const event = fire(installEvent());

    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByRole("button", { name: "Installer" })).not.toBeInTheDocument();
  });

  it("renders nothing on the server", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iPhone);

    expect(renderToString(<InstallPromptBanner />)).toBe("");
  });
});
