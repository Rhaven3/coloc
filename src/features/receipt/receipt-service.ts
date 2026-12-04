import { apiClient } from "#/api-client.ts";
import type { Receipt, ReceiptPage, ReceiptPeriod } from "#/features/receipt/types/Receipt.ts";
import { monthPeriod } from "#/features/receipt/types/Receipt.ts";

/** Taille de page maximale acceptée par l'API. */
const PAGE_SIZE = 100;

export const receiptService = {
  /** Tous les tickets de la période, du plus récent au plus ancien, en parcourant toutes les pages. */
  getReceipts: async (period: ReceiptPeriod): Promise<Receipt[]> => {
    const receipts: Receipt[] = [];
    let page = 0;
    let totalPages: number;
    do {
      const response = await apiClient.get<ReceiptPage>(`/receipts`, {
        params: { ...period, page, size: PAGE_SIZE },
      });
      receipts.push(...response.data.content);
      totalPages = response.data.page.totalPages;
      page++;
    } while (page < totalPages);
    return receipts;
  },

  /** Tickets du mois de `date` (le mois en cours par défaut). */
  getMonthlyReceipts: (date: Date = new Date()): Promise<Receipt[]> => receiptService.getReceipts(monthPeriod(date)),
};
