import { describe, expect, it } from "vitest";
import type { Receipt } from "#/features/receipt/types/Receipt.ts";
import { budgetOf, monthPeriod } from "#/features/receipt/types/Receipt.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

const roommate = (id: number): Roommate => ({ id, name: `R${id}`, initial: "R", color: "nova" });

const receipt = (roommateId: number | null, priceCents: number): Receipt => ({
  id: crypto.randomUUID(),
  productId: crypto.randomUUID(),
  roommateId,
  priceCents,
  purchasedAt: "2026-12-01T10:00:00Z",
});

describe("monthPeriod", () => {
  it("covers the whole month", () => {
    expect(monthPeriod(new Date(2026, 8, 15))).toEqual({ from: "2026-09-01", to: "2026-09-30" });
  });

  it("handles February in a leap year", () => {
    expect(monthPeriod(new Date(2028, 1, 3))).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});

describe("budgetOf", () => {
  it("sums the expenses of each roommate in cents", () => {
    const budget = budgetOf([receipt(1, 499), receipt(1, 101), receipt(2, 300)], [roommate(1), roommate(2)]);

    expect(budget).toEqual({ total: 900, part: 450, depenses: { 1: 600, 2: 300 } });
  });

  it("ignores receipts of roommates who left", () => {
    const budget = budgetOf([receipt(null, 1000), receipt(9, 500), receipt(1, 200)], [roommate(1), roommate(2)]);

    expect(budget).toEqual({ total: 200, part: 100, depenses: { 1: 200, 2: 0 } });
  });

  it("has no share without roommates", () => {
    expect(budgetOf([], [])).toEqual({ total: 0, part: 0, depenses: {} });
  });
});
