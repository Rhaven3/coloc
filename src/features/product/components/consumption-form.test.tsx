import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConsumptionForm } from "#/features/product/components/consumption-form.tsx";
import type { ProductCategory } from "#/features/product/types/product.ts";

const papier: ProductCategory = {
  id: 1,
  name: "Papier toilette",
  unit: "rouleaux",
  threshold: 10,
  stock: 24,
  lowStock: false,
  stockValueCents: 750,
};

const consume = async (quantity: string) => {
  const input = screen.getByLabelText(/Quantité utilisée/);
  await userEvent.clear(input);
  await userEvent.type(input, quantity);
  await userEvent.click(screen.getByRole("button", { name: "Retirer du stock" }));
};

describe("ConsumptionForm", () => {
  it("sends the quantity used", async () => {
    const onSubmit = vi.fn().mockResolvedValue("ok");
    render(<ConsumptionForm productCategory={papier} onSubmit={onSubmit} />);

    await consume("3");

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: 1, quantity: 3 });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("refuses more than the stock", async () => {
    const onSubmit = vi.fn();
    render(<ConsumptionForm productCategory={papier} onSubmit={onSubmit} />);

    await consume("30");

    expect(screen.getByText("Il n'en reste que 24 rouleaux")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("explains when the stock changed in the meantime", async () => {
    render(<ConsumptionForm productCategory={papier} onSubmit={vi.fn().mockResolvedValue("insufficient-stock")} />);

    await consume("5");

    expect(await screen.findByRole("alert")).toHaveTextContent("Le stock a changé entre-temps");
  });
});
