import type { ProductCategoryListProps } from "#/features/product/types/product-props.ts";
import { ProductCategoryDialog } from "#/features/product/components/product-category-dialog.tsx";
import { buyersOf } from "#/features/product/types/product.ts";

export function ProductCategoryList({
  roommates,
  categories,
  products,
  onConsume,
  buyerRoommate,
}: ProductCategoryListProps) {
  const productCards = categories.map((p) => {
    return (
      <ProductCategoryDialog
        key={"p-category-" + p.id}
        productCategory={p}
        buyers={buyersOf(p.id, products)}
        roommates={roommates}
        onConsume={onConsume}
        buyerRoommate={buyerRoommate}
      />
    );
  });

  return <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{productCards}</div>;
}
