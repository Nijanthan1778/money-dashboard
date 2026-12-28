import { Pagination, Select } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { CaretDownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import {
  fetchTransactions,
  saveCategory,
  type Control,
  type Filters,
  type ListQuery,
  type Transaction,
  type TransactionPage,
} from "./api";
import { CategoryMenu } from "./CategoryMenu";
import { Empty } from "./Empty";
import { ErrorMessage } from "./ErrorMessage";
import { formatDate, formatPaise } from "./format";
import { RowSkeletons, SLOW_MS } from "./Skeletons";

const TYPING_PAUSE_MS = 300;
const PAGE_SIZES = ["10", "25", "50"];

type Props = {
  filters: Filters;
  list: ListQuery;
  version: number;
  categories: string[];
  isBlocked: (control: Control) => boolean;
  onUse: (control: Control) => void;
  onListChange: (list: ListQuery, control: Control) => void;
  onLoadingChange: (isLoading: boolean) => void;
  onRefresh: () => void;
  onCategorySaved: (category: string) => void;
};

export function TransactionTable({
  filters,
  list,
  version,
  categories,
  isBlocked,
  onUse,
  onListChange,
  onLoadingChange,
  onRefresh,
  onCategorySaved,
}: Props) {
  const [data, setData] = useState<TransactionPage | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const tableBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isLatest = true; // a slow answer to an older search must not replace a newer one
    onLoadingChange(true);
    const slow = setTimeout(() => setIsSlow(true), SLOW_MS);
    fetchTransactions(filters, list)
      .then((page) => {
        if (!isLatest) return;
        // Correcting the only row of the last page can leave that page empty.
        const lastPage = Math.max(1, Math.ceil(page.total / list.pageSize));
        if (list.page > lastPage) return onListChange({ ...list, page: lastPage }, "paging");
        setData(page);
        setLoadError("");
        setSaveError("");
      })
      .catch((e: Error) => isLatest && setLoadError(e.message))
      .finally(() => {
        clearTimeout(slow);
        if (!isLatest) return;
        setIsSlow(false);
        onLoadingChange(false);
      });
    return () => {
      isLatest = false;
      clearTimeout(slow);
    };
  }, [filters, list, version]);

  // A new page, search or filter starts at the first row.
  useEffect(() => {
    tableBox.current?.scrollTo(0, 0);
  }, [filters, list]);

  async function correct(row: Transaction, category: string) {
    setSaveError("");
    onUse("row");
    onLoadingChange(true);
    setIsSlow(true); // the skeleton at once, until the new list is here
    try {
      await saveCategory(row.id, category);
      onCategorySaved(category); // loads the list again, which ends the skeleton
    } catch (e) {
      setIsSlow(false); // the old rows come back, with the old category
      onLoadingChange(false);
      setSaveError(`The category was not saved. ${(e as Error).message}`);
    }
  }

  const isReady = data !== null && !isSlow;

  return (
    <section className="card table-card rise">
      <div className="section-head">
        <div>
          <h2>Transactions</h2>
          <p className="sub">
            Change a category if it is wrong. <span className="dot" /> marks the ones you changed.
          </p>
        </div>
        <SearchBox
          text={list.search}
          isBlocked={isBlocked("search")}
          onSearch={(search) => onListChange({ ...list, search, page: 1 }, "search")}
        />
      </div>
      {saveError && <ErrorMessage text={saveError} />}
      {loadError ? (
        <ErrorMessage text={loadError} onRetry={onRefresh} />
      ) : (
        <>
          <div className="table-scroll" ref={tableBox} aria-busy={!isReady}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Account</th>
                  <th>Category</th>
                  <th className="amount">In</th>
                  <th className="amount">Out</th>
                </tr>
              </thead>
              <tbody>
                {isReady ? (
                  data.rows.map((row) => (
                    <Row
                      key={row.id}
                      row={row}
                      categories={categories}
                      isBlocked={isBlocked("row")}
                      onCorrect={correct}
                    />
                  ))
                ) : (
                  <RowSkeletons count={list.pageSize} />
                )}
              </tbody>
            </table>
            {isReady && data.total === 0 && (
              <Empty
                title="No transactions found"
                text="Try another word, or choose another category, account or period."
              />
            )}
          </div>
          {data && (
            <Pager
              total={data.total}
              list={list}
              isBlocked={isBlocked("paging")}
              onListChange={(next) => onListChange(next, "paging")}
            />
          )}
        </>
      )}
    </section>
  );
}

type SearchBoxProps = { text: string; isBlocked: boolean; onSearch: (search: string) => void };

function SearchBox({ text, isBlocked, onSearch }: SearchBoxProps) {
  const search = useDebouncedCallback(onSearch, TYPING_PAUSE_MS);
  return (
    <label className="search" inert={isBlocked}>
      <MagnifyingGlassIcon size={16} aria-hidden />
      <input
        type="search"
        placeholder="Search description or shop"
        aria-label="Search transactions"
        maxLength={100}
        defaultValue={text} // still there after a visit to the other screen
        onChange={(e) => search(e.target.value.trim())}
      />
    </label>
  );
}

type RowProps = {
  row: Transaction;
  categories: string[];
  isBlocked: boolean;
  onCorrect: (row: Transaction, category: string) => void;
};

function Row({ row, categories, isBlocked, onCorrect }: RowProps) {
  const amount = formatPaise(Math.abs(row.amountPaise));
  const name = row.merchant ?? row.description;
  // Card rows often have only the shop name, so do not show the same words twice.
  const hasMoreText = name.toLowerCase() !== row.description.toLowerCase();
  return (
    <tr>
      <td className="date">{formatDate(row.date)}</td>
      <td className="description">
        {name}
        {hasMoreText && <small>{row.description}</small>}
        {row.repairNote && <small>Repaired: {row.repairNote}</small>}
      </td>
      <td className="account">
        <span className="chip" data-account={row.account}>
          {row.account === "bank" ? "Bank" : "Card"}
        </span>
      </td>
      <td className="category">
        <CategoryMenu
          value={row.category}
          options={categories.length > 0 ? categories : [row.category]}
          onChange={(category) => onCorrect(row, category)}
        >
          <button
            type="button"
            className="category-button"
            inert={isBlocked}
            aria-label={`Category of ${name}: ${row.category}`}
          >
            <span>{row.category}</span>
            <CaretDownIcon size={16} aria-hidden />
          </button>
        </CategoryMenu>
        {row.isCorrected && (
          <span className="dot" role="img" aria-label="Changed by you" title="Changed by you" />
        )}
      </td>
      <td className="amount in">{row.amountPaise > 0 && amount}</td>
      <td className="amount">{row.amountPaise < 0 && amount}</td>
    </tr>
  );
}

type PagerProps = {
  total: number;
  list: ListQuery;
  isBlocked: boolean;
  onListChange: (list: ListQuery) => void;
};

function Pager({ total, list, isBlocked, onListChange }: PagerProps) {
  const { page, pageSize } = list;
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <div className="pager" inert={isBlocked}>
      <label className="page-size">
        Rows per page
        <Select
          data={PAGE_SIZES}
          value={String(pageSize)}
          onChange={(size) => onListChange({ ...list, pageSize: Number(size), page: 1 })}
          allowDeselect={false}
          withCheckIcon={false}
          variant="unstyled"
          rightSection={<CaretDownIcon size={14} weight="fill" />}
          rightSectionWidth={20}
          w={48}
          // The list opens on top of the number.
          comboboxProps={{ width: 64, position: "top-start", offset: { mainAxis: -36, crossAxis: -9 } }}
          classNames={{ dropdown: "page-size-list", option: "page-size-option" }}
        />
      </label>
      <span role="status">
        {first} to {last} of {total}
      </span>
      <Pagination
        size={32}
        gap={4}
        radius={10}
        color="var(--violet)"
        value={page}
        total={Math.ceil(total / pageSize)}
        onChange={(next) => onListChange({ ...list, page: next })}
        getControlProps={(control) => ({ "aria-label": `${control} page` })}
      />
    </div>
  );
}
