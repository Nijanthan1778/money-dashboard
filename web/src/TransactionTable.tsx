import { Pagination, Select } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { IconCaretDownFilled } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import {
  fetchCategories,
  fetchTransactions,
  saveCategory,
  type Filters,
  type ListQuery,
  type Transaction,
  type TransactionPage,
} from "./api";
import { formatDate, formatPaise } from "./format";

const TYPING_PAUSE_MS = 300;
const PAGE_SIZES = ["10", "25", "50"];

type Props = {
  filters: Filters;
  list: ListQuery;
  version: number;
  onListChange: (list: ListQuery) => void;
  onCorrected: () => void;
};

export function TransactionTable({ filters, list, version, onListChange, onCorrected }: Props) {
  const [data, setData] = useState<TransactionPage | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [error, setError] = useState("");
  const tableBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCategories()
      .then((all) => setCategories(all.map((c) => c.name)))
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    let isLatest = true; // a slow answer to an older search must not replace a newer one
    fetchTransactions(filters, list)
      .then((page) => {
        if (!isLatest) return;
        // Correcting the only row of the last page can leave that page empty.
        const lastPage = Math.max(1, Math.ceil(page.total / list.pageSize));
        if (list.page > lastPage) return onListChange({ ...list, page: lastPage });
        setData(page);
        setError("");
      })
      .catch((e: Error) => isLatest && setError(e.message));
    return () => {
      isLatest = false;
    };
  }, [filters, list, version]);

  // A new page, search or filter starts at the first row.
  useEffect(() => {
    tableBox.current?.scrollTo(0, 0);
  }, [filters, list]);

  function showRow(changed: Transaction) {
    setData(
      (page) => page && { ...page, rows: page.rows.map((r) => (r.id === changed.id ? changed : r)) },
    );
  }

  async function correct(row: Transaction, category: string) {
    setError("");
    showRow({ ...row, category }); // show the choice at once, before the server answers
    try {
      await saveCategory(row.id, category);
      onCorrected();
    } catch (e) {
      showRow(row);
      setError(`The category was not saved. ${(e as Error).message}`);
    }
  }

  return (
    <section className="table-card">
      <div className="section-head">
        <h2>Transactions</h2>
        <span className="note">
          <span className="dot" /> Category changed by you
        </span>
        <select
          aria-label="Show category"
          value={list.category}
          onChange={(e) => onListChange({ ...list, category: e.target.value, page: 1 })}
        >
          <option value="">All categories</option>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <SearchBox text={list.search} onSearch={(search) => onListChange({ ...list, search, page: 1 })} />
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="table-scroll" ref={tableBox}>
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
                {data.rows.map((row) => (
                  <Row key={row.id} row={row} categories={categories} onCorrect={correct} />
                ))}
              </tbody>
            </table>
          </div>
          {data.total === 0 && <p className="empty">No transactions match your search and filters.</p>}
          <Pager total={data.total} list={list} onListChange={onListChange} />
        </>
      )}
    </section>
  );
}

type SearchBoxProps = { text: string; onSearch: (search: string) => void };

function SearchBox({ text, onSearch }: SearchBoxProps) {
  const search = useDebouncedCallback(onSearch, TYPING_PAUSE_MS);
  return (
    <input
      type="search"
      className="search"
      placeholder="Search description or shop"
      aria-label="Search transactions"
      maxLength={100}
      defaultValue={text} // still there after a visit to the other screen
      onChange={(e) => search(e.target.value.trim())}
    />
  );
}

type RowProps = {
  row: Transaction;
  categories: string[];
  onCorrect: (row: Transaction, category: string) => void;
};

function Row({ row, categories, onCorrect }: RowProps) {
  const amount = formatPaise(Math.abs(row.amountPaise));
  const name = row.merchant ?? row.description;
  // Card rows often have only the shop name, so do not show the same words twice.
  const hasMoreText = name.toLowerCase() !== row.description.toLowerCase();
  return (
    <tr>
      <td className="date">{formatDate(row.date)}</td>
      <td>
        {name}
        {hasMoreText && <small>{row.description}</small>}
        {row.repairNote && <small>Repaired: {row.repairNote}</small>}
      </td>
      <td>{row.account === "bank" ? "Bank" : "Card"}</td>
      <td className="category">
        <select
          value={row.category}
          aria-label={`Category of ${name}`}
          onChange={(e) => onCorrect(row, e.target.value)}
        >
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        {row.isCorrected && (
          <span className="dot" role="img" aria-label="Changed by you" title="Changed by you" />
        )}
      </td>
      <td className="amount">{row.amountPaise > 0 && amount}</td>
      <td className="amount">{row.amountPaise < 0 && amount}</td>
    </tr>
  );
}

type PagerProps = { total: number; list: ListQuery; onListChange: (list: ListQuery) => void };

function Pager({ total, list, onListChange }: PagerProps) {
  const { page, pageSize } = list;
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <div className="pager">
      <label className="page-size">
        Rows per page
        <Select
          data={PAGE_SIZES}
          value={String(pageSize)}
          onChange={(size) => onListChange({ ...list, pageSize: Number(size), page: 1 })}
          allowDeselect={false}
          withCheckIcon={false}
          variant="unstyled"
          rightSection={<IconCaretDownFilled size={14} />}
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
        radius={4}
        color="var(--blue)"
        value={page}
        total={Math.ceil(total / pageSize)}
        onChange={(next) => onListChange({ ...list, page: next })}
        getControlProps={(control) => ({ "aria-label": `${control} page` })}
      />
    </div>
  );
}
