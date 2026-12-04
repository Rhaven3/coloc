import { isAxiosError } from "axios";
import { apiClient } from "#/api-client.ts";
import type { Problem } from "#/api/types.ts";
import type {
  Consumption,
  ConsumptionFormValue,
  ConsumptionResult,
  CreateProduct,
  Product,
  ProductCategory,
  ProductFormValues,
} from "#/features/product/types/product.ts";

export const productService = {
  /** Lots en stock, du plus ancien au plus récent. */
  getProducts: async (): Promise<Product[]> => {
    const response = await apiClient.get<Product[]>(`/products`);
    return response.data;
  },

  /** Catégories avec leur stock, `lowStock` et la valeur du stock calculés par l'API. */
  getProductCategories: async (): Promise<ProductCategory[]> => {
    const response = await apiClient.get<ProductCategory[]>(`/product-categories`);
    return response.data;
  },

  createProduct: async (values: ProductFormValues): Promise<Product> => {
    const body: CreateProduct = {
      categoryId: values.categoryId,
      buyerId: values.buyerId,
      quantity: values.quantity,
      priceCents: Math.round(values.price * 100),
    };
    const response = await apiClient.post<Product>(`/products`, body);
    return response.data;
  },

  /** Retire `quantity` unités du stock de la catégorie (les lots les plus anciens d'abord). */
  consume: async ({ categoryId, quantity }: ConsumptionFormValue): Promise<ConsumptionResult> => {
    try {
      await apiClient.post<Consumption>(`/product-categories/${categoryId}/consumptions`, { quantity });
      return "ok";
    } catch (error) {
      if (isAxiosError<Problem>(error) && error.response?.data.type === "urn:coloc:problem:insufficient-stock") {
        return "insufficient-stock";
      }
      throw error;
    }
  },
};
