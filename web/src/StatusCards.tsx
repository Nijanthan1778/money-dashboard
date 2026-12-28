import type { Summary } from "./api";
import { formatPaise } from "./format";

const transactions = (count: number) => `${count} ${count === 1 ? "transaction" : "transactions"}`;

export function StatusCards({ totals, counts }: Pick<Summary, "totals" | "counts">) {
  return (
    <dl className="cards">
      <Card
        label="Income"
        paise={totals.incomePaise}
        note={transactions(counts.income)}
        color="var(--income)"
        icon="M18 6 6 18M6 9v9h9"
      />
      <Card
        label="Expenses"
        paise={totals.expensePaise}
        note={transactions(counts.expense)}
        color="var(--expense)"
        icon="M6 18 18 6M9 6h9v9"
      />
      <Card
        label="Net"
        paise={totals.incomePaise - totals.expensePaise}
        note="Income minus expenses"
        color="#289f55"
        icon="M5 9h14M5 15h14"
      />
      <Card
        label="Investments"
        paise={totals.investmentPaise}
        note={`${transactions(counts.investment)}, not in expenses`}
        color="#896db3"
        icon="M4 17l5-6 4 3 7-8M15 6h5v5"
      />
    </dl>
  );
}

type CardProps = { label: string; paise: number; note: string; color: string; icon: string };

function Card({ label, paise, note, color, icon }: CardProps) {
  return (
    <div className="card">
      <dt>{label}</dt>
      <dd className="card-amount">{formatPaise(paise)}</dd>
      <dd className="card-note">{note}</dd>
      <svg viewBox="0 0 24 24" stroke={color} aria-hidden="true">
        <path d={icon} />
      </svg>
    </div>
  );
}
