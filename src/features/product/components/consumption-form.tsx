import type { ConsumptionFormProps } from "#/features/product/types/product-props.ts";
import { useForm } from "@tanstack/react-form";
import { Label } from "#/shared/components/ui/label.tsx";
import { Input } from "#/shared/components/ui/input.tsx";
import { Button } from "#/shared/components/ui/button.tsx";
import { DialogFooter } from "#/shared/components/ui/dialog.tsx";
import { useRef, useState } from "react";

/** Saisie de la quantité utilisée : elle est retirée du stock de la catégorie. */
export function ConsumptionForm({ productCategory, onSubmit, onCancel }: ConsumptionFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [insufficientStock, setInsufficientStock] = useState(false);
  const { stock, unit } = productCategory;

  const form = useForm({
    defaultValues: {
      quantity: Math.min(1, stock),
    },
    onSubmit: async ({ value }) => {
      const result = await onSubmit({ categoryId: productCategory.id, quantity: value.quantity });
      setInsufficientStock(result === "insufficient-stock");
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4"
    >
      <form.Field
        name="quantity"
        validators={{
          onChange: ({ value }) => {
            if (value > stock) {
              return `Il n'en reste que ${stock} ${unit}`;
            } else if (value <= 0) {
              return "La quantité doit être supérieure à 0";
            }
          },
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={field.name}>
              Quantité utilisée ({unit}, {stock} en stock)
            </Label>
            <Input
              id={field.name}
              name={field.name}
              type="number"
              min={1}
              max={stock}
              value={field.state.value}
              onBlur={field.handleBlur}
              ref={inputRef}
              onFocus={() => inputRef.current?.select()}
              className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              onChange={(e) => field.handleChange(Number(e.target.value))}
            />
            {field.state.meta.errors.length > 0 ? (
              <p className="text-xs text-destructive">{field.state.meta.errors.join(", ")}</p>
            ) : null}
          </div>
        )}
      </form.Field>
      {insufficientStock ? (
        <p role="alert" className="text-xs text-destructive">
          Le stock a changé entre-temps et ne suffit plus : vérifie la quantité restante.
        </p>
      ) : null}
      <DialogFooter className="mt-4">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
          {([canSubmit, isSubmitting]) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting || stock === 0}>
              {isSubmitting ? "Mise à jour..." : "Retirer du stock"}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
