import { beforeEach, describe, expect, it } from "vitest";
import { SNOOZE_DAYS, isInstalled, isIos, isSnoozed, snooze } from "#/features/install/install-prompt.ts";

const DAY = 24 * 60 * 60 * 1000;

const iPhone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const macSafari = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";

describe("isIos", () => {
  it("recognises an iPhone", () => {
    expect(isIos({ userAgent: iPhone, maxTouchPoints: 5 })).toBe(true);
  });

  it("recognises an iPad, which reports itself as a Mac with a touch screen", () => {
    expect(isIos({ userAgent: macSafari, maxTouchPoints: 5 })).toBe(true);
  });

  it("does not take a Mac or an Android phone for an iPhone", () => {
    expect(isIos({ userAgent: macSafari, maxTouchPoints: 0 })).toBe(false);
    expect(isIos({ userAgent: android, maxTouchPoints: 5 })).toBe(false);
  });
});

describe("isInstalled", () => {
  const displayMode = (standalone: boolean) => (query: string) => ({
    matches: standalone && query === "(display-mode: standalone)",
  });

  it("is true when the app runs in its own window", () => {
    expect(isInstalled({ matchMedia: displayMode(true), navigator: {} })).toBe(true);
  });

  it("is true for an app opened from the iPhone home screen", () => {
    expect(isInstalled({ matchMedia: displayMode(false), navigator: { standalone: true } })).toBe(true);
  });

  it("is false in a browser tab", () => {
    expect(isInstalled({ matchMedia: displayMode(false), navigator: { standalone: false } })).toBe(false);
  });

  it("calls matchMedia on the window, as browsers require", () => {
    const context = {
      navigator: {},
      matchMedia(this: unknown) {
        if (this !== context) {
          throw new TypeError("Illegal invocation");
        }
        return { matches: true };
      },
    };

    expect(isInstalled(context)).toBe(true);
  });

  it("is false in a browser without matchMedia", () => {
    expect(isInstalled({ navigator: {} })).toBe(false);
  });
});

describe("snooze", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("is not snoozed by default", () => {
    expect(isSnoozed(localStorage, Date.now())).toBe(false);
  });

  it(`hides the prompt for ${SNOOZE_DAYS} days after « Plus tard »`, () => {
    const now = Date.now();
    snooze(localStorage, now);

    expect(isSnoozed(localStorage, now + (SNOOZE_DAYS * DAY) / 2)).toBe(true);
    expect(isSnoozed(localStorage, now + SNOOZE_DAYS * DAY)).toBe(false);
  });

  it("ignores an unreadable value instead of hiding the prompt forever", () => {
    localStorage.setItem("coloc.installPrompt.snoozedAt", "n'importe quoi");

    expect(isSnoozed(localStorage, Date.now())).toBe(false);
  });

  it("does not break when the storage is unavailable", () => {
    const blocked = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
    } as unknown as Storage;

    expect(isSnoozed(blocked, Date.now())).toBe(false);
    expect(() => snooze(blocked, Date.now())).not.toThrow();
  });
});
