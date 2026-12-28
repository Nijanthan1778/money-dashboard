import { useHash } from "@mantine/hooks";
import { useEffect, useState, type CSSProperties } from "react";
import {
  fetchCategories,
  fetchLastLoad,
  fetchSummary,
  reloadFiles,
  type Control,
  type Filters,
  type ListQuery,
  type MonthTotals,
  type Summary,
} from "./api";
import { Alert } from "./Alert";
import { CategoryChart } from "./CategoryChart";
import { Empty } from "./Empty";
import { ErrorMessage } from "./ErrorMessage";
import { CategoryFilter, FilterBar } from "./FilterBar";
import { formatLastLoad, formatMonth } from "./format";
import { Insight } from "./Insight";
import { Menu, type Screen } from "./Menu";
import { MonthlyChart } from "./MonthlyChart";
import { ReloadButton } from "./ReloadButton";
import { showRipple } from "./ripple";
import { DashboardSkeleton, SLOW_MS } from "./Skeletons";
import { StatusCards } from "./StatusCards";
import { TransactionTable } from "./TransactionTable";

const NO_FILTERS: Filters = { account: "", fromMonth: "", toMonth: "" };

export function App() {
  // The address says which screen is open: "#transactions" or "#dashboard".
  const [hash, setHash] = useHash({ getInitialValueInEffect: false });
  const screen: Screen = hash === "#transactions" ? "transactions" : "dashboard";
  // Each screen has its own account and period.
  const [dashboardFilters, setDashboardFilters] = useState(NO_FILTERS);
  const [listFilters, setListFilters] = useState(NO_FILTERS);
  const [list, setList] = useState<ListQuery>({ category: "", search: "", page: 1, pageSize: 10 });
  // The transaction filters that a chart click set, not the user by hand.
  const [chartControls, setChartControls] = useState<Control[]>([]);
  // What the user had on the transactions screen before that click.
  const [beforeChart, setBeforeChart] = useState({ filters: listFilters, list });
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [isListLoading, setIsListLoading] = useState(true);
  const [lastUsed, setLastUsed] = useState<Control | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  // The months for the lines in the number cards.
  const [trendMonths, setTrendMonths] = useState<MonthTotals[]>([]);
  const [allMonths, setAllMonths] = useState<string[]>([]);
  const [lastLoad, setLastLoad] = useState<string | null>(null);
  // Goes up after a reload, a corrected category or "Try again", so everything is fetched again.
  const [version, setVersion] = useState(0);
  const [isReloading, setIsReloading] = useState(false);
  const [nextAlert, setNextAlert] = useState(""); // shown when the new data is here
  // The id makes a second message start its own 5 seconds.
  const [alert, setAlert] = useState<{ id: number; text: string } | null>(null);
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
    // One month alone has no trend, so the cards then show it as a dot in the whole year.
    const { account, fromMonth, toMonth } = dashboardFilters;
    const isOneMonth = fromMonth !== "" && fromMonth === toMonth;
    Promise.all([
      fetchSummary(dashboardFilters),
      isOneMonth ? fetchSummary({ ...NO_FILTERS, account }) : null,
    ])
      .then(([data, year]) => {
        if (!isLatest) return;
        // With the same numbers the old object stays, or the bars would grow again for nothing.
        setSummary((old) => (JSON.stringify(old) === JSON.stringify(data) ? old : data));
        setTrendMonths((year ?? data).months);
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
  }, [dashboardFilters, version]);

  // Leaving the transactions screen undoes what a chart click set: the user's own filters and
  // search come back. What the user changed by hand after the click stays.
  useEffect(() => {
    if (screen !== "dashboard" || chartControls.length === 0) return;
    const isFromChart = (control: Control) => chartControls.includes(control);
    const period = isFromChart("period") ? beforeChart.filters : listFilters;
    setListFilters({
      account: (isFromChart("account") ? beforeChart.filters : listFilters).account,
      fromMonth: period.fromMonth,
      toMonth: period.toMonth,
    });
    setList({
      ...list,
      category: (isFromChart("category") ? beforeChart.list : list).category,
      search: (isFromChart("search") ? beforeChart.list : list).search,
      page: 1,
    });
    setChartControls([]);
  }, [screen]);

  function refresh() {
    setReloadError("");
    setVersion((v) => v + 1);
    // Busy from this moment, so an alert waits for the new data.
    setIsSummaryLoading(true);
    setIsListLoading(true);
  }

  // While new data is on its way, only the control that asked for it can be used.
  const isBusy = isReloading || (screen === "dashboard" ? isSummaryLoading : isListLoading);
  const isBlocked = (control: Control) => isBusy && control !== lastUsed;

  // The alert waits for the new list, so it never shows on top of the skeleton.
  useEffect(() => {
    if (isBusy || !nextAlert) return;
    setAlert({ id: Date.now(), text: nextAlert });
    setNextAlert("");
  }, [isBusy, nextAlert]);

  function changeFilters(next: Filters, control: Control) {
    setLastUsed(control);
    if (screen === "dashboard") {
      setDashboardFilters(next);
    } else {
      setListFilters(next);
      setChartControls(chartControls.filter((c) => c !== control));
      setList({ ...list, page: 1 }); // the old page may not exist in the new list
    }
  }

  function changeList(next: ListQuery, control: Control) {
    setLastUsed(control);
    setChartControls(chartControls.filter((c) => c !== control));
    setList(next);
  }

  /**
   * A click in a chart opens exactly the rows behind that bar, so it replaces the filters
   * and the search of the transactions screen until the user leaves it.
   */
  function openTransactions(next: Filters, category: string) {
    setLastUsed(null);
    setBeforeChart({ filters: listFilters, list });
    setChartControls(["account", "period", "category", "search"]);
    setListFilters(next);
    setList({ ...list, category, search: "", page: 1 });
    setHash("transactions");
  }

  function categorySaved(category: string) {
    setNextAlert(`Category changed to ${category}`);
    refresh();
  }

  async function reload() {
    setLastUsed(null);
    setIsReloading(true);
    setReloadError("");
    try {
      const { inserted } = await reloadFiles();
      refresh();
      setNextAlert(inserted === 0 ? "No new transactions" : `${inserted} new transactions`);
    } catch (e) {
      setReloadError((e as Error).message);
    } finally {
      setIsReloading(false);
    }
  }

  const [firstMonth] = allMonths;
  const lastMonth = allMonths.at(-1);

  return (
    <div className={`app ${screen}`} onPointerDown={showRipple}>
      <header>
        <div className="title">
          <div className="eyebrow">
            {firstMonth && lastMonth && `${formatMonth(firstMonth)} to ${formatMonth(lastMonth)}`}
          </div>
          <h1>Money dashboard</h1>
          <p>Your income and spending, from your bank account and credit card.</p>
        </div>
        {lastLoad && <p>Last load: {formatLastLoad(lastLoad)}</p>}
        <ReloadButton isBusy={isBusy} onReload={reload} />
      </header>
      <div className="alert-place" role="status">
        {alert && <Alert key={alert.id} text={alert.text} onClose={() => setAlert(null)} />}
      </div>
      <div className="toolbar">
        <Menu current={screen} />
        <FilterBar
          filters={screen === "dashboard" ? dashboardFilters : listFilters}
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
      </div>
      <main aria-busy={screen === "dashboard" && !loadError && !summary}>
        {reloadError && <ErrorMessage text={reloadError} />}
        {screen === "dashboard" && loadError && <ErrorMessage text={loadError} onRetry={refresh} />}
        {screen === "dashboard" && !loadError && !summary && <DashboardSkeleton />}
        {screen === "dashboard" && !loadError && summary && (
          <>
            <StatusCards summary={summary} trendMonths={trendMonths} />
            <div className="charts">
              <section className="card rise" style={{ "--order": 4 } as CSSProperties}>
                <div className="section-head">
                  <div>
                    <h2>Income and expenses</h2>
                    <p className="sub">
                      Click a month to see its transactions. Card bill payments and transfers between
                      own accounts are left out.
                    </p>
                  </div>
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
                          openTransactions({ ...dashboardFilters, fromMonth: month, toMonth: month }, "")
                        }
                      />
                    </div>
                    <Insight
                      months={summary.months}
                      categories={summary.categories}
                      totals={summary.totals}
                    />
                  </>
                ) : (
                  <Empty title="No transactions here" text="Choose another account or period." />
                )}
              </section>
              <section className="card rise" style={{ "--order": 5 } as CSSProperties}>
                <div className="section-head">
                  <div>
                    <h2>Expenses by category</h2>
                    <p className="sub">Click a category to see its transactions.</p>
                  </div>
                </div>
                {summary.categories.length > 0 ? (
                  <CategoryChart
                    categories={summary.categories}
                    onOpen={(category) => openTransactions(dashboardFilters, category)}
                  />
                ) : (
                  <Empty title="No expenses here" text="Choose another account or period." />
                )}
              </section>
            </div>
          </>
        )}
        {screen === "transactions" && (
          <TransactionTable
            filters={listFilters}
            list={list}
            version={version}
            categories={categories}
            isBlocked={isBlocked}
            onUse={setLastUsed}
            onListChange={changeList}
            onLoadingChange={setIsListLoading}
            onRefresh={refresh}
            onCategorySaved={categorySaved}
          />
        )}
      </main>
    </div>
  );
}
