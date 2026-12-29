import type { Receipt, ReceiptPage } from "#/api/types.ts";
import type { Roommate } from "#/features/roommate/types/roommate.ts";
import type { BudgetData } from "#/shared/utils.ts";

export type { Receipt, ReceiptPage };

/** Filtre de date de `GET /receipts` : dates `YYYY-MM-DD` incluses, dans le fuseau de la coloc. */
export type ReceiptPeriod = {
  from: string;
  to: string;
};

const isoDate = (year: number, monthIndex: number, day: number) =>
  `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** Du 1er au dernier jour du mois de `date`. */
export function monthPeriod(date: Date): ReceiptPeriod {
  const year = date.getFullYear();
  const month = date.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { from: isoDate(year, month, 1), to: isoDate(year, month, lastDay) };
}

/**
 * Dépenses de chaque colocataire, total et part de chacun, en centimes. Les tickets sans acheteur (`roommateId` à
 * `null` : non assigné, ou parti de la coloc) ou dont l'acheteur n'est plus dans la liste sont ignorés.
 */
export function budgetOf(receipts: Receipt[], roommates: Roommate[]): BudgetData {
  const depenses: Record<number, number> = {};
  for (const roommate of roommates) {
    depenses[roommate.id] = 0;
  }
  for (const receipt of receipts) {
    if (receipt.roommateId !== null && receipt.roommateId in depenses) {
      depenses[receipt.roommateId] += receipt.priceCents;
    }
  }
  const total = Object.values(depenses).reduce((a, b) => a + b, 0);
  const part = roommates.length > 0 ? total / roommates.length : 0;
  return { total, part, depenses };
}
