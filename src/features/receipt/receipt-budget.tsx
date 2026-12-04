import type { ProductBudgetProps } from "#/features/product/types/product-props.ts";
import { Panel } from "#/shared/components/ui/Panel.tsx";
import { Avatar } from "#/shared/components/ui/Avatar.tsx";
import { euros } from "#/lib/utils.ts";

export function ReceiptBudget({ roommates, receipts, budget }: ProductBudgetProps) {
  return (
    <Panel title="Budget partagé" meta={`Ce mois · ${euros(budget.total / 100)}`}>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {roommates.map((c) => {
          const solde = budget.depenses[c.id] - budget.part;
          const covered = !receipts.length || solde >= 0;
          return (
            <div key={c.id} className="rounded-xl border border-line bg-panel p-3">
              <div className="flex items-center gap-2">
                <Avatar roommate={c} />
                <span className="text-[13px] font-medium">{c.name}</span>
              </div>
              <div className="mt-2 font-mono text-[13px] font-medium">
                {receipts.length ? euros(budget.depenses[c.id] / 100) : "0 €"}
              </div>
              <div className={`mt-0.5 text-[11px] font-medium ${covered ? "text-nova" : "text-joya"}`}>
                {covered ? "à couvert ✓" : `doit ${euros(Math.abs(solde) / 100)}`}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
