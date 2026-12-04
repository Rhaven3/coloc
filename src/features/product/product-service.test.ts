import { AxiosError, AxiosHeaders } from "axios";
import type { AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import { productService } from "#/features/product/product-service.ts";

vi.mock("#/api-client.ts", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

const post = vi.mocked(apiClient.post);

const problem = (status: number, type: string) => {
  const response = { status, data: { type }, headers: {}, config: { headers: new AxiosHeaders() } } as AxiosResponse;
  return new AxiosError("Request failed", undefined, undefined, undefined, response);
};

describe("productService.createProduct", () => {
  it("sends the price in cents", async () => {
    post.mockResolvedValue({ data: {} });

    await productService.createProduct({ categoryId: 2, buyerId: 1, quantity: 6, price: 4.35 });

    expect(post).toHaveBeenCalledWith("/products", { categoryId: 2, buyerId: 1, quantity: 6, priceCents: 435 });
  });
});

describe("productService.consume", () => {
  it("posts the consumed quantity", async () => {
    post.mockResolvedValue({ data: {} });

    await expect(productService.consume({ categoryId: 3, quantity: 2 })).resolves.toBe("ok");
    expect(post).toHaveBeenCalledWith("/product-categories/3/consumptions", { quantity: 2 });
  });

  it("reports an insufficient stock", async () => {
    post.mockRejectedValue(problem(422, "urn:coloc:problem:insufficient-stock"));

    await expect(productService.consume({ categoryId: 3, quantity: 99 })).resolves.toBe("insufficient-stock");
  });

  it("rethrows other errors", async () => {
    const error = problem(404, "urn:coloc:problem:not-found");
    post.mockRejectedValue(error);

    await expect(productService.consume({ categoryId: 42, quantity: 1 })).rejects.toBe(error);
  });
});
