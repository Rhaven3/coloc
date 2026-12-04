import type { Roommate } from "#/features/roommate/types/roommate.ts";
import type {
  ConsumptionFormValue,
  ConsumptionResult,
  Product,
  ProductCategory,
  ProductFormValues,
} from "#/features/product/types/product.ts";
import type { ComponentProps } from "react";
import type { Receipt } from "#/features/receipt/types/Receipt.ts";
import type { BudgetData } from "#/shared/utils.ts";

export interface ProductCategoryListProps {
  roommates: Roommate[];
  categories: ProductCategory[];
  products: Product[];
  onConsume: (value: ConsumptionFormValue) => Promise<ConsumptionResult>;
  buyerRoommate: Record<number, boolean>;
}

export interface ProductBudgetProps {
  roommates: Roommate[];
  receipts: Receipt[];
  budget: BudgetData;
}

export interface ProductCategoryCardProps extends ComponentProps<"article"> {
  category: ProductCategory;
  lastBuyers: Roommate[];
  nextBuyers: Roommate[];
}

export interface CreateProductButtonProps {
  categories?: ProductCategory[];
  roommates?: Roommate[];
  onProductCreated: (values: ProductFormValues) => void | Promise<void>;
}

export interface CreateProductFormProps {
  categories?: ProductCategory[];
  roommates?: Roommate[];
  onSubmit: (values: ProductFormValues) => void | Promise<void>;
  onCancel?: () => void;
}

export interface ConsumptionFormProps {
  productCategory: ProductCategory;
  onSubmit: (value: ConsumptionFormValue) => Promise<ConsumptionResult>;
  onCancel?: () => void;
}

export interface DialogProductCategoryProps {
  productCategory: ProductCategory;
  buyers: number[];
  roommates: Roommate[];
  onConsume: (value: ConsumptionFormValue) => Promise<ConsumptionResult>;
  buyerRoommate: Record<number, boolean>;
}
