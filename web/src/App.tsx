import { useEffect, useState } from "react";
import { MonthlyChart, type MonthTotal } from "./MonthlyChart";

export function App() {
  const [months, setMonths] = useState<MonthTotal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/summary")
      .then((res) => {
        if (!res.ok) throw new Error(`The server answered with status ${res.status}`);
        return res.json() as Promise<{ months: MonthTotal[] }>;
      })
      .then((data) => setMonths(data.months))
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main>
      <h1>Money Dashboard</h1>
      <h2>Money in and out by month</h2>
      <p>
        Early version: card bill payments and transfers between own accounts are still included, so
        these are not yet true income and expenses.
      </p>
      {error && <p role="alert">Could not load the data. {error}</p>}
      {!error && !months && <p>Loading…</p>}
      {months && <MonthlyChart months={months} />}
    </main>
  );
}
