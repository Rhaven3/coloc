import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCategoryCard } from "#/features/product/components/product-category-card.tsx";
import type { ProductCategory } from "#/features/product/types/product.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";

const joya: Roommate = { id: 1, name: "Joya", initial: "J", color: "joya" };
const nova: Roommate = { id: 2, name: "Nova", initial: "N", color: "nova" };

const category = (overrides: Partial<ProductCategory>): ProductCategory => ({
  id: 1,
  name: "Papier toilette",
  unit: "rouleaux",
  threshold: 10,
  stock: 24,
  lowStock: false,
  stockValueCents: 750,
  ...overrides,
});

describe("ProductCategoryCard", () => {
  it("shows the stock, its value and the buyers of the lots in stock", () => {
    render(<ProductCategoryCard category={category({})} lastBuyers={[joya, nova]} nextBuyers={[]} />);

    expect(screen.getByText("24 rouleaux")).toBeInTheDocument();
    expect(screen.getByText(/7,50/)).toBeInTheDocument();
    expect(screen.getByText("Joya")).toBeInTheDocument();
    expect(screen.getByText("Nova")).toBeInTheDocument();
  });

  it("does not crash when no buyer is known and the stock is not low", () => {
    render(<ProductCategoryCard category={category({})} lastBuyers={[]} nextBuyers={[]} />);

    expect(screen.getByText("Papier toilette")).toBeInTheDocument();
  });

  it("follows lowStock from the API and names who should buy", () => {
    render(
      <ProductCategoryCard
        category={category({ stock: 0, lowStock: true, stockValueCents: 0 })}
        lastBuyers={[]}
        nextBuyers={[nova]}
      />,
    );

    expect(screen.getByText("épuisé")).toBeInTheDocument();
    expect(screen.getByText(/doit en acheter/)).toBeInTheDocument();
  });
});
