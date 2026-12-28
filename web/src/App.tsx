import { useHash } from "@mantine/hooks";
import { useEffect, useState } from "react";
import {
  fetchCategories,
  fetchLastLoad,
  fetchSummary,
  reloadFiles,
  type Control,
  type Filters,
  type ListQuery,
  type Summary,
} from "./api";
import { CategoryChart } from "./CategoryChart";
import { ErrorMessage } from "./ErrorMessage";
import { CategoryFilter, FilterBar } from "./FilterBar";
import { formatLastLoad } from "./format";
import { Menu, type Screen } from "./Menu";
import { MonthlyChart } from "./MonthlyChart";
import { DashboardSkeleton, SLOW_MS } from "./Skeletons";
import { StatusCards } from "./StatusCards";
import { TransactionTable } from "./TransactionTable";

const NO_FILTERS: Filters = { account: "", fromMonth: "", toMonth: "" };

export function App() {
  // The address says which screen is open: "#transactions" or "#dashboard".
  const [hash, setHash] = useHash({ getInitialValueInEffect: false });
  const screen: Screen = hash === "#transactions" ? "transactions" : "dashboard";
  const [filters, setFilters] = useState(NO_FILTERS);
  const [list, setList] = useState<ListQuery>({ category: "", search: "", page: 1, pageSize: 10 });
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [isListLoading, setIsListLoading] = useState(true);
  const [lastUsed, setLastUsed] = useState<Control | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [allMonths, setAllMonths] = useState<string[]>([]);
  const [lastLoad, setLastLoad] = useState<string | null>(null);
  // Goes up after a reload, a corrected category or "Try again", so everything is fetched again.
  const [version, setVersion] = useState(0);
  const [isReloading, setIsReloading] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reloadError, setReloadError] = useState("");

  useEffect(() => {
    fetchLastLoad()
      .then((load) => setLastLoad(load.finishedAt))
      .catch((e: Error) => setLoadError(e.message));
  }, [version]);

  useEffect(() => {
    fetchCategories()
      .then((all) => setCategories(all.map((c) => c.name)))
      .catch((e: Error) => setLoadError(e.message));
  }, [version]);

  // The month lists show every month, also when the page is filtered.
  useEffect(() => {
    fetchSummary(NO_FILTERS)
      .then((all) => setAllMonths(all.months.map((m) => m.month)))
      .catch((e: Error) => setLoadError(e.message));
  }, [version]);

  useEffect(() => {
    let isLatest = true; // a slow answer to an older filter must not replace a newer one
    setIsSummaryLoading(true);
    const slow = setTimeout(() => setSummary(null), SLOW_MS); // no numbers means the skeleton
    fetchSummary(filters)
      .then((data) => {
        if (!isLatest) return;
        setSummary(data);
        setLoadError("");
      })
      .catch((e: Error) => isLatest && setLoadError(e.message))
      .finally(() => {
        clearTimeout(slow);
        if (isLatest) setIsSummaryLoading(false);
      });
    return () => {
      isLatest = false;
      clearTimeout(slow);
    };
  }, [filters, version]);

  function refresh() {
    setReloadError("");
    setVersion((v) => v + 1);
  }

  // While new data is on its way, only the control that asked for it can be used.
  const isBusy = isReloading || (screen === "dashboard" ? isSummaryLoading : isListLoading);
  const isBlocked = (control: Control) => isBusy && control !== lastUsed;

  function changeFilters(next: Filters, control: Control) {
    setLastUsed(control);
    setFilters(next);
    setList({ ...list, page: 1 }); // the old page may not exist in the new list
  }

  function changeList(next: ListQuery, control: Control) {
    setLastUsed(control);
    setList(next);
  }

  /** A click in a chart. An old search is cleared, because it would hide some of the rows. */
  function openTransactions(next: Filters, category: string) {
    setLastUsed(null);
    setFilters(next);
    setList({ ...list, category, search: "", page: 1 });
    setHash("transactions");
  }

  async function reload() {
    setLastUsed(null);
    setIsReloading(true);
    setMessage("");
    setReloadError("");
    try {
      const { inserted } = await reloadFiles();
      refresh();
      setMessage(inserted === 0 ? "No new transactions" : `${inserted} new transactions`);
    } catch (e) {
      setReloadError((e as Error).message);
    } finally {
      setIsReloading(false);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Money Dashboard</h1>
        <p role="status">{message}</p>
        {lastLoad && <p>Last load: {formatLastLoad(lastLoad)}</p>}
        <button onClick={reload} disabled={isBusy}>
          {isReloading ? "Reloading…" : "Reload"}
        </button>
      </header>
      <Menu current={screen} />
      <div className="screen">
        <FilterBar
          filters={filters}
          months={allMonths}
          isBlocked={isBlocked}
          onChange={changeFilters}
        >
          {screen === "transactions" && (
            <CategoryFilter
              category={list.category}
              categories={categories}
              isBlocked={isBlocked("category") || categories.length === 0}
              onChange={(category) => changeList({ ...list, category, page: 1 }, "category")}
            />
          )}
        </FilterBar>
        <main className={screen} aria-busy={screen === "dashboard" && !loadError && !summary}>
          {reloadError && <ErrorMessage text={reloadError} />}
          {screen === "dashboard" && loadError && <ErrorMessage text={loadError} onRetry={refresh} />}
          {screen === "dashboard" && !loadError && !summary && <DashboardSkeleton />}
          {screen === "dashboard" && !loadError && summary && (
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
                  {summary.months.length > 0 ? (
                    <>
                      <div className="chart month-chart">
                        <MonthlyChart
                          months={summary.months}
                          onOpen={(month) =>
                            openTransactions({ ...filters, fromMonth: month, toMonth: month }, "")
                          }
                        />
                      </div>
                      <p className="note">
                        Click a month to see its transactions. Card bill payments and transfers between
                        own accounts are left out of this chart.
                      </p>
                    </>
                  ) : (
                    <p className="empty">No transactions here. Choose another account or period.</p>
                  )}
                </section>
                <section>
                  <div className="section-head">
                    <h2>Expenses by category</h2>
                  </div>
                  {summary.categories.length > 0 ? (
                    <>
                      <CategoryChart
                        categories={summary.categories}
                        onOpen={(category) => openTransactions(filters, category)}
                      />
                      <p className="note">Click a category to see its transactions.</p>
                    </>
                  ) : (
                    <p className="empty">No expenses here. Choose another account or period.</p>
                  )}
                </section>
              </div>
            </>
          )}
          {screen === "transactions" && (
            <TransactionTable
              filters={filters}
              list={list}
              version={version}
              categories={categories}
              isBlocked={isBlocked}
              onUse={setLastUsed}
              onListChange={changeList}
              onLoadingChange={setIsListLoading}
              onRefresh={refresh}
            />
          )}
        </main>
      </div>
    </div>
  );
}
