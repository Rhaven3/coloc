import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/shared/components/ui/dialog.tsx";
import { ProductCategoryCard } from "#/features/product/components/product-category-card.tsx";
import { roommateService } from "#/features/roommate/roommate-service.ts";
import type { DialogProductCategoryProps } from "#/features/product/types/product-props.ts";
import { ConsumptionForm } from "#/features/product/components/consumption-form.tsx";
import type { ConsumptionFormValue } from "#/features/product/types/product.ts";

export function ProductCategoryDialog({
  productCategory,
  buyers,
  roommates,
  onConsume,
  buyerRoommate,
}: DialogProductCategoryProps) {
  const lastBuyers = buyers.flatMap((id) => roommateService.findRoommateById(id, roommates) ?? []);
  const firstBuyer = lastBuyers.at(0);

  const nexts = roommates.filter((roommate) => buyerRoommate[roommate.id]);

  const [open, setOpen] = useState(false);

  const handleSubmit = async (value: ConsumptionFormValue) => {
    const result = await onConsume(value);
    if (result === "ok") {
      setOpen(false);
    }
    return result;
  };

  return (
    <Dialog key={productCategory.id} open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <ProductCategoryCard category={productCategory} lastBuyers={lastBuyers} nextBuyers={nexts} />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Éditer le produit commun <span className={`text-${firstBuyer?.color}`}>{productCategory.name}</span>
          </DialogTitle>
          <DialogDescription>Il y en a en moins ?</DialogDescription>
        </DialogHeader>
        <ConsumptionForm productCategory={productCategory} onSubmit={handleSubmit} onCancel={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
