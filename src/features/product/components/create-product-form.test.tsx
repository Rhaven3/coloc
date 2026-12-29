import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CreateProductForm } from "#/features/product/components/create-product-form.tsx";
import type { ProductCategory } from "#/features/product/types/product.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

const papier: ProductCategory = {
  id: 3,
  name: "Papier toilette",
  unit: "rouleaux",
  threshold: 10,
  stock: 0,
  lowStock: true,
  stockValueCents: 0,
};

const roommates: Roommate[] = [
  { id: 1, name: "Nova", initial: "N", color: "nova" },
  { id: 2, name: "Joya", initial: "J", color: "joya" },
];

// La liste déroulante de Radix s'appuie sur des API du navigateur absentes de jsdom
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const renderForm = () => {
  const onSubmit = vi.fn();
  render(<CreateProductForm categories={[papier]} roommates={roommates} onSubmit={onSubmit} />);
  return onSubmit;
};

const chooseBuyer = async (name: string) => {
  await userEvent.click(screen.getByRole("combobox", { name: "Acheteur" }));
  await userEvent.click(await screen.findByRole("option", { name }));
};

const submit = () => userEvent.click(screen.getByRole("button", { name: "Ajouter le produit" }));

describe("CreateProductForm", () => {
  it("sends the chosen buyer", async () => {
    const onSubmit = renderForm();

    await chooseBuyer("Joya");
    await submit();

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: 3, buyerId: 2, quantity: 1, price: 0 });
  });

  it("offers « Non assigné » last, without preselecting it", async () => {
    renderForm();
    const buyer = screen.getByRole("combobox", { name: "Acheteur" });

    expect(buyer).toHaveTextContent("Nova");
    await userEvent.click(buyer);

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["Nova", "Joya", "Non assigné"]);
  });

  it("sends no buyer for an unassigned purchase", async () => {
    const onSubmit = renderForm();

    await chooseBuyer("Non assigné");
    await submit();

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: 3, buyerId: null, quantity: 1, price: 0 });
  });

  it("explains that an unassigned purchase is left out of the budget", async () => {
    renderForm();
    expect(screen.queryByText("Ne compte pas dans le budget")).not.toBeInTheDocument();

    await chooseBuyer("Non assigné");

    expect(screen.getByText("Ne compte pas dans le budget")).toBeInTheDocument();
  });
});
