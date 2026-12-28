import { Skeleton } from "@mantine/core";

/** An answer slower than this shows a skeleton. A quick one keeps the old numbers until it is here. */
export const SLOW_MS = 300;

// Made-up sizes, only to look like bars.
const MONTH_BARS = [60, 85, 55, 62, 58, 88, 70, 60, 78, 65, 95, 55];
const CATEGORY_BARS = [90, 60, 52, 40, 36, 32, 30, 28, 18, 14];

/** Has the same layout as the dashboard, so nothing jumps when the numbers arrive. */
export function DashboardSkeleton() {
  return (
    <>
      <div className="cards">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="card stat stat-skeleton">
            <Skeleton height={14} width="40%" />
            <Skeleton height={28} width="80%" />
            <Skeleton height={12} width="55%" />
            <Skeleton height={36} />
          </div>
        ))}
      </div>
      <div className="charts">
        <section className="card">
          <Skeleton height={18} width={220} mb={10} />
          <Skeleton height={14} width="70%" mb={24} />
          <div className="chart month-chart">
            <div className="month-skeleton">
              {MONTH_BARS.map((size, i) => (
                <Skeleton key={i} height={`${size}%`} radius={6} />
              ))}
            </div>
          </div>
        </section>
        <section className="card">
          <Skeleton height={18} width={190} mb={10} />
          <Skeleton height={14} width="60%" mb={24} />
          <div className="category-skeleton">
            {CATEGORY_BARS.map((size, i) => (
              <Skeleton key={i} height={16} width={`${size}%`} radius={6} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

/** Table rows, for inside a <tbody>. The "In" cell is empty, like in most real rows. */
export function RowSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <tr key={i}>
      <td className="date">
        <Skeleton height={12} width={80} />
      </td>
      <td className="description">
        <Skeleton height={12} width={130} mb={6} />
        <Skeleton height={9} width={190} />
      </td>
      <td className="account">
        <Skeleton height={12} width={36} />
      </td>
      <td className="category">
        <Skeleton height={36} width={170} />
      </td>
      <td className="amount in"></td>
      <td className="amount">
        <Skeleton height={12} width={70} ml="auto" />
      </td>
    </tr>
  ));
}
