import { useEffect, useState } from "react";
import { fetchSummary, type Summary } from "./api";
import { formatPaise } from "./format";
import { MonthlyChart } from "./MonthlyChart";

export function App() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSummary()
      .then(setSummary)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main>
      <h1>Money Dashboard</h1>
      {error && <p role="alert">Could not load the data. {error}</p>}
      {!error && !summary && <p>Loading…</p>}
      {summary && (
        <>
          <dl className="totals">
            <Total label="Income" paise={summary.totals.incomePaise} />
            <Total label="Expenses" paise={summary.totals.expensePaise} />
            <Total label="Net" paise={summary.totals.incomePaise - summary.totals.expensePaise} />
            <Total label="Investments" paise={summary.totals.investmentPaise} />
          </dl>
          <h2>Income and expenses by month</h2>
          <p>
            Card bill payments and transfers between own accounts are left out. Investments are not
            counted as expenses.
          </p>
          <MonthlyChart months={summary.months} />
        </>
      )}
    </main>
  );
}

function Total({ label, paise }: { label: string; paise: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{formatPaise(paise)}</dd>
    </div>
  );
}
