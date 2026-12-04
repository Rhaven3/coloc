import { describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import { receiptService } from "#/features/receipt/receipt-service.ts";
import type { Receipt, ReceiptPage } from "#/features/receipt/types/Receipt.ts";

vi.mock("#/api-client.ts", () => ({
  apiClient: { get: vi.fn() },
}));

const get = vi.mocked(apiClient.get);

const receipt = (id: string): Receipt => ({
  id,
  productId: "p",
  roommateId: 1,
  priceCents: 100,
  purchasedAt: "2026-12-01T10:00:00Z",
});

const page = (number: number, totalPages: number, content: Receipt[]): { data: ReceiptPage } => ({
  data: { content, page: { number, size: 100, totalElements: totalPages * 100, totalPages } },
});

describe("receiptService.getReceipts", () => {
  it("reads every page of the period", async () => {
    get.mockReset();
    get.mockResolvedValueOnce(page(0, 2, [receipt("a")])).mockResolvedValueOnce(page(1, 2, [receipt("b")]));

    const receipts = await receiptService.getReceipts({ from: "2026-12-01", to: "2026-12-31" });

    expect(receipts.map((r) => r.id)).toEqual(["a", "b"]);
    expect(get).toHaveBeenNthCalledWith(1, "/receipts", {
      params: { from: "2026-12-01", to: "2026-12-31", page: 0, size: 100 },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/receipts", {
      params: { from: "2026-12-01", to: "2026-12-31", page: 1, size: 100 },
    });
  });

  it("stops after one call when there is no receipt", async () => {
    get.mockReset();
    get.mockResolvedValueOnce(page(0, 0, []));

    await expect(receiptService.getReceipts({ from: "2026-12-01", to: "2026-12-31" })).resolves.toEqual([]);
    expect(get).toHaveBeenCalledTimes(1);
  });
});

describe("receiptService.getMonthlyReceipts", () => {
  it("filters on the given month", async () => {
    get.mockReset();
    get.mockResolvedValueOnce(page(0, 1, []));

    await receiptService.getMonthlyReceipts(new Date(2025, 8, 10));

    expect(get).toHaveBeenCalledWith("/receipts", {
      params: { from: "2025-09-01", to: "2025-09-30", page: 0, size: 100 },
    });
  });
});
