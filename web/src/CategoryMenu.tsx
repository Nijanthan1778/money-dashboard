import { Menu } from "@mantine/core";
import { CheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

type Props = {
  value: string;
  options: string[]; // "" means all categories
  onChange: (category: string) => void;
  children: ReactNode; // the button that opens the list
};

/** The list of categories, for the filter and for each table row. */
export function CategoryMenu({ value, options, onChange, children }: Props) {
  return (
    <Menu position="bottom-start" width={224} checkIcon={<CheckIcon size={16} />}>
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown className="category-list" ref={showChosen}>
        <Menu.RadioGroup value={value} onChange={(next) => next !== value && onChange(next)}>
          {options.map((name) => (
            <Menu.RadioItem key={name} value={name} closeMenuOnClick>
              {name || "All categories"}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

/** The list is longer than its box, so it opens with the chosen category in the middle. */
function showChosen(list: HTMLDivElement | null) {
  const chosen = list?.querySelector<HTMLElement>('[aria-checked="true"]');
  if (list && chosen) list.scrollTop = chosen.offsetTop - list.clientHeight / 2;
}
