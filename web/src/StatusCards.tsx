import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ScalesIcon,
  TrendUpIcon,
  type Icon as IconType,
} from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import type { MonthTotals, Summary } from "./api";
import { formatMonth, formatMonthShort, formatPaise } from "./format";
import { useCountUp } from "./useCountUp";

const transactions = (count: number) => `${count} ${count === 1 ? "transaction" : "transactions"}`;

type Props = { summary: Summary; trendMonths: MonthTotals[] };

export function StatusCards({ summary, trendMonths }: Props) {
  const { totals, counts, months } = summary;
  // The line can show more months than the numbers. Then a dot marks the month of the numbers.
  const [first] = months;
  const dotMonth = first && months.length < trendMonths.length ? first.month : "";
  const dotAt = trendMonths.findIndex((m) => m.month === dotMonth);
  const trend = {
    dotAt,
    dotName: dotMonth && formatMonth(dotMonth),
    monthNames: trendMonths.map((m) => formatMonthShort(m.month)),
  };

  return (
    <dl className="cards">
      <Card
        order={0}
        label="Income"
        icon={ArrowDownLeftIcon}
        paise={totals.incomePaise}
        note={transactions(counts.income)}
        values={trendMonths.map((m) => m.incomePaise)}
        {...trend}
      />
      <Card
        order={1}
        label="Expenses"
        icon={ArrowUpRightIcon}
        paise={totals.expensePaise}
        note={transactions(counts.expense)}
        values={trendMonths.map((m) => m.expensePaise)}
        {...trend}
      />
      <Card
        order={2}
        label="Net"
        icon={ScalesIcon}
        paise={totals.incomePaise - totals.expensePaise}
        note="Income minus expenses"
        values={trendMonths.map((m) => m.incomePaise - m.expensePaise)}
        {...trend}
      />
      <Card
        order={3}
        label="Investments"
        icon={TrendUpIcon}
        paise={totals.investmentPaise}
        note={`${transactions(counts.investment)}, not in expenses`}
        values={trendMonths.map((m) => m.investmentPaise)}
        {...trend}
      />
    </dl>
  );
}

type CardProps = {
  order: number;
  label: string;
  icon: IconType;
  paise: number;
  note: string;
  values: number[]; // one for each month
  dotAt: number; // -1 when there is no dot
  dotName: string;
  monthNames: string[];
};

function Card(props: CardProps) {
  const { order, label, icon: Icon, paise, note, values, dotAt, dotName, monthNames } = props;
  const shown = useCountUp(paise);
  return (
    <div className="card stat rise" style={{ "--order": order } as CSSProperties}>
      <dt>
        <Icon size={16} aria-hidden />
        {label}
        {dotName && <span className="dot-name">{dotName}</span>}
      </dt>
      {/* A screen reader gets the real amount, not every number on the way to it. */}
      <dd className="stat-amount">
        <span aria-hidden>{formatPaise(shown)}</span>
        <span className="hidden-text">{formatPaise(paise)}</span>
      </dd>
      <dd className="stat-note">{note}</dd>
      <dd className="trend" aria-hidden>
        <TrendLine values={values} dotAt={dotAt} />
      </dd>
      {/* Says what the line shows: one point for each month, from the first to the last. */}
      {monthNames.length > 1 && (
        <dd className="trend-months" aria-hidden>
          <span>{monthNames[0]}</span>
          <span className="trend-unit">by month</span>
          <span>{monthNames.at(-1)}</span>
        </dd>
      )}
    </div>
  );
}

const WIDTH = 200;
const HEIGHT = 36;

/** One point for each month. One month alone has no trend. */
function TrendLine({ values, dotAt }: { values: number[]; dotAt: number }) {
  if (values.length < 2) return null;
  const lowest = Math.min(0, ...values);
  const size = Math.max(...values, 0) - lowest || 1;
  const x = (i: number) => (i / (values.length - 1)) * WIDTH;
  const y = (value: number) => HEIGHT - 2 - ((value - lowest) / size) * (HEIGHT - 6);
  const line = `M${values.map((value, i) => `${x(i).toFixed(1)} ${y(value).toFixed(1)}`).join("L")}`;
  const dotValue = values[dotAt];
  return (
    <>
      {/* The key draws the line again when the numbers change. */}
      <svg key={line} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
        <path className="trend-area" d={`${line}L${WIDTH} ${HEIGHT}L0 ${HEIGHT}Z`} />
        <path className="trend-line" d={line} />
      </svg>
      {/* Not inside the svg, because the svg is stretched and the dot would not be round. */}
      {dotValue !== undefined && (
        <span
          key={`${line} ${dotAt}`}
          className="trend-dot"
          style={{ left: `${(x(dotAt) / WIDTH) * 100}%`, top: `${(y(dotValue) / HEIGHT) * 100}%` }}
        />
      )}
    </>
  );
}
