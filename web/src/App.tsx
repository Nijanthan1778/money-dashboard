import { useEffect, useState } from "react";
import { fetchLastLoad, fetchSummary, reloadFiles, type Filters, type Summary } from "./api";
import { CategoryChart } from "./CategoryChart";
import { FilterBar } from "./FilterBar";
import { formatLastLoad } from "./format";
import { MonthlyChart } from "./MonthlyChart";
import { StatusCards } from "./StatusCards";

const NO_FILTERS: Filters = { account: "", fromMonth: "", toMonth: "" };

export function App() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [allMonths, setAllMonths] = useState<string[]>([]);
  const [lastLoad, setLastLoad] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0); // changes after a reload, to fetch again
  const [isReloading, setIsReloading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchLastLoad()
      .then((load) => setLastLoad(load.finishedAt))
      .catch((e: Error) => setError(e.message));
  }, []);

  // The month lists show every month, also when the page is filtered.
  useEffect(() => {
    fetchSummary(NO_FILTERS)
      .then((all) => setAllMonths(all.months.map((m) => m.month)))
      .catch((e: Error) => setError(e.message));
  }, [reloadCount]);

  useEffect(() => {
    let isLatest = true; // a slow answer to an older filter must not replace a newer one
    fetchSummary(filters)
      .then((data) => {
        if (!isLatest) return;
        setSummary(data);
        setError("");
      })
      .catch((e: Error) => isLatest && setError(e.message));
    return () => {
      isLatest = false;
    };
  }, [filters, reloadCount]);

  async function reload() {
    setIsReloading(true);
    setMessage("");
    try {
      const { finishedAt, inserted } = await reloadFiles();
      setLastLoad(finishedAt);
      setReloadCount((count) => count + 1);
      setMessage(inserted === 0 ? "No new transactions" : `${inserted} new transactions`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsReloading(false);
    }
  }

  return (
    <>
      <header>
        <h1>Money Dashboard</h1>
        <p role="status">{message}</p>
        {lastLoad && <p>Last load: {formatLastLoad(lastLoad)}</p>}
        <button onClick={reload} disabled={isReloading}>
          {isReloading ? "Reloading…" : "Reload"}
        </button>
      </header>
      <FilterBar filters={filters} months={allMonths} onChange={setFilters} />
      <main>
        {error && (
          <p role="alert" className="error">
            Could not load the data. {error}
          </p>
        )}
        {!summary && !error && <p>Loading…</p>}
        {summary && (
          <>
            <StatusCards totals={summary.totals} counts={summary.counts} />
            <div className="charts">
              <section>
                <div className="section-head">
                  <h2>Income and expenses by month</h2>
                  <div className="legend">
                    <span className="key income">Income</span>
                    <span className="key expense">Expenses</span>
                  </div>
                </div>
                <div className="month-chart">
                  <MonthlyChart months={summary.months} />
                </div>
                <p className="note">
                  Card bill payments and transfers between own accounts are left out.
                </p>
              </section>
              <section>
                <div className="section-head">
                  <h2>Expenses by category</h2>
                </div>
                <CategoryChart categories={summary.categories} />
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}
