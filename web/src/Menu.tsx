import { IconLayoutDashboard, IconReceipt } from "@tabler/icons-react";

export type Screen = "dashboard" | "transactions";

const ITEMS = [
  { screen: "dashboard", name: "Dashboard", icon: IconLayoutDashboard },
  { screen: "transactions", name: "Transactions", icon: IconReceipt },
] as const;

/** Real links, so the browser's Back button, refresh and "open in new tab" all work. */
export function Menu({ current }: { current: Screen }) {
  return (
    <nav aria-label="Screens">
      <ul>
        {ITEMS.map(({ screen, name, icon: Icon }) => (
          <li key={screen}>
            <a href={`#${screen}`} aria-current={screen === current ? "page" : undefined}>
              <Icon size={22} aria-hidden />
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
