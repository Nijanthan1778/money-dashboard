/** What the user picked on the dashboard. A filter that is left out matches everything. */
export type Filters = { from?: string; to?: string; account?: "bank" | "card" };

/** Both days are included. Values are passed as parameters, never put into the SQL text. */
export const FILTER_SQL = `
  (@from IS NULL OR date >= @from)
  AND (@to IS NULL OR date <= @to)
  AND (@account IS NULL OR source = @account)`;

export const filterParams = ({ from, to, account }: Filters) => ({
  from: from ?? null,
  to: to ?? null,
  account: account ?? null,
});

/** Fastify checks the query string against this, so 2026-02-31 is refused. */
export const filterSchema = {
  type: "object",
  properties: {
    from: { type: "string", format: "date" },
    to: { type: "string", format: "date" },
    account: { enum: ["bank", "card"] },
  },
};
