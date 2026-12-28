import { Menu, Popover } from "@mantine/core";
import { MonthPicker } from "@mantine/dates";
import {
  IconBuildingBank,
  IconCalendarMonth,
  IconChevronDown,
  IconCreditCard,
  IconTag,
  IconWallet,
  type TablerIcon,
} from "@tabler/icons-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import type { Control, Filters } from "./api";
import { formatMonth } from "./format";

type Props = {
  filters: Filters;
  months: string[];
  isBlocked: (control: Control) => boolean;
  onChange: (filters: Filters, control: Control) => void;
  children?: ReactNode; // filters that only one screen has
};

export function FilterBar({ filters, months, isBlocked, onChange, children }: Props) {
  return (
    <div className="filters">
      <AccountFilter
        account={filters.account}
        isBlocked={isBlocked("account")}
        onChange={(account) => onChange({ ...filters, account }, "account")}
      />
      <PeriodFilter
        from={filters.fromMonth}
        to={filters.toMonth}
        months={months}
        isBlocked={isBlocked("period")}
        onChange={(fromMonth, toMonth) => onChange({ ...filters, fromMonth, toMonth }, "period")}
      />
      {children}
    </div>
  );
}

const ACCOUNTS = {
  "": { name: "All accounts", icon: IconWallet },
  bank: { name: "Bank", icon: IconBuildingBank },
  card: { name: "Card", icon: IconCreditCard },
};

type AccountFilterProps = {
  account: Filters["account"];
  isBlocked: boolean;
  onChange: (account: Filters["account"]) => void;
};

function AccountFilter({ account, isBlocked, onChange }: AccountFilterProps) {
  return (
    <Menu position="bottom-start" width={220} shadow="lg">
      <Menu.Target>
        <FilterButton
          label="Account"
          value={ACCOUNTS[account].name}
          icon={ACCOUNTS[account].icon}
          className="filter blue"
          inert={isBlocked}
        />
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup
          value={account}
          onChange={(value) => onChange(value as Filters["account"])}
        >
          {Object.entries(ACCOUNTS).map(([value, { name, icon: Icon }]) => (
            <Menu.RadioItem
              key={value}
              value={value}
              rightSection={<Icon size={16} color="var(--text-soft)" aria-hidden />}
              closeMenuOnClick
            >
              {name}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

type PeriodFilterProps = {
  from: string;
  to: string;
  months: string[];
  isBlocked: boolean;
  onChange: (from: string, to: string) => void;
};

function PeriodFilter({ from, to, months, isBlocked, onChange }: PeriodFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  // The first month the user clicked, while we wait for the second one.
  const [start, setStart] = useState<string | null>(null);

  function setOpen(open: boolean) {
    setIsOpen(open);
    setStart(null);
  }

  // Mantine uses full dates, "2026-05-01". We use months, "2026-05".
  function pick([first, last]: [string | null, string | null]) {
    if (first && last) {
      onChange(first.slice(0, 7), last.slice(0, 7));
      setOpen(false);
    } else {
      setStart(first);
    }
  }

  const firstDay = (month: string | undefined) => (month ? `${month}-01` : undefined);

  return (
    <Popover
      opened={isOpen}
      onChange={setOpen}
      position="bottom-start"
      shadow="lg"
      trapFocus
      returnFocus
    >
      <Popover.Target>
        <FilterButton
          label="Period"
          value={periodName(from, to)}
          icon={IconCalendarMonth}
          className="filter orange"
          inert={isBlocked}
          onClick={() => setOpen(!isOpen)}
        />
      </Popover.Target>
      <Popover.Dropdown aria-label="Choose the first and the last month">
        <MonthPicker
          type="range"
          allowSingleDateInRange
          value={start ? [start, null] : [firstDay(from) ?? null, firstDay(to) ?? null]}
          onChange={pick}
          defaultDate={firstDay(to || months.at(-1))}
          minDate={firstDay(months.at(0))}
          maxDate={firstDay(months.at(-1))}
        />
        <div className="period-foot">
          <span>{start ? "Now pick the last month" : "Pick the first month"}</span>
          <button
            className="link"
            onClick={() => {
              onChange("", "");
              setOpen(false);
            }}
          >
            All months
          </button>
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}

type CategoryFilterProps = {
  category: string;
  categories: string[];
  isBlocked: boolean;
  onChange: (category: string) => void;
};

export function CategoryFilter({ category, categories, isBlocked, onChange }: CategoryFilterProps) {
  return (
    <Menu position="bottom-start" width={220} shadow="lg">
      <Menu.Target>
        <FilterButton
          label="Category"
          value={category || "All categories"}
          icon={IconTag}
          className="filter green"
          inert={isBlocked}
        />
      </Menu.Target>
      <Menu.Dropdown className="category-list">
        <Menu.RadioGroup value={category} onChange={onChange}>
          {["", ...categories].map((name) => (
            <Menu.RadioItem key={name} value={name} closeMenuOnClick>
              {name || "All categories"}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

function periodName(from: string, to: string): string {
  if (!from) return "All months";
  if (from === to) return formatMonth(from);
  return `${formatMonth(from)} to ${formatMonth(to)}`;
}

type FilterButtonProps = ComponentProps<"button"> & {
  label: string;
  value: string;
  icon: TablerIcon;
};

/** Mantine adds the click and screen reader props, so the rest go on the button. */
function FilterButton({ label, value, icon: Icon, ...rest }: FilterButtonProps) {
  return (
    <button {...rest} type="button">
      <Icon size={16} aria-hidden />
      <span>{label}:</span>
      <span className="filter-value">{value}</span>
      <IconChevronDown size={16} className="filter-arrow" aria-hidden />
    </button>
  );
}
