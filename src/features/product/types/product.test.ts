import { describe, expect, it } from "vitest";
import { buyersOf } from "#/features/product/types/product.ts";
import type { Product } from "#/features/product/types/product.ts";

const lot = (categoryId: number, buyerId: number | null): Product => ({
  id: crypto.randomUUID(),
  categoryId,
  quantity: 1,
  buyerId,
  purchasedAt: "2026-12-01T10:00:00Z",
  receiptId: null,
});

describe("buyersOf", () => {
  it("lists the buyers of the category's lots once, oldest lot first", () => {
    const products = [lot(1, 2), lot(2, 3), lot(1, 1), lot(1, 2)];

    expect(buyersOf(1, products)).toEqual([2, 1]);
  });

  it("ignores lots whose buyer left the flatshare", () => {
    expect(buyersOf(1, [lot(1, null), lot(1, 3)])).toEqual([3]);
  });

  it("returns no buyer for a category without lots", () => {
    expect(buyersOf(4, [lot(1, 2)])).toEqual([]);
  });
});
