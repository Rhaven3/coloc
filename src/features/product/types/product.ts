import type { Consumption, CreateProduct, Product, ProductCategory } from "#/api/types.ts";

export type { Consumption, CreateProduct, Product, ProductCategory };

/** Saisie du formulaire d'achat : le prix est en euros, converti en centimes à l'envoi. */
export type ProductFormValues = {
  categoryId: number;
  /** `null` : achat non assigné, hors budget. */
  buyerId: number | null;
  quantity: number;
  price: number;
};

export type ConsumptionFormValue = {
  categoryId: number;
  quantity: number;
};

/** Résultat d'une consommation : `insufficient-stock` si le stock ne suffit plus (modifié entre-temps). */
export type ConsumptionResult = "ok" | "insufficient-stock";

/**
 * Acheteurs des lots en stock d'une catégorie, sans doublon, du lot le plus ancien au plus récent. Les lots sans
 * acheteur (`buyerId` à `null` : non assigné, ou parti de la coloc) sont ignorés.
 */
export function buyersOf(categoryId: number, products: Product[]): number[] {
  const buyers = new Set<number>();
  for (const product of products) {
    if (product.categoryId === categoryId && product.buyerId !== null) {
      buyers.add(product.buyerId);
    }
  }
  return [...buyers];
}
