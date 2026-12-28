# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Money Dashboard loads a bank export (CSV) and a credit card export (JSON), stores them in SQLite and shows income and expenses by month and by category. All data is made up.

## Commands

Needs Node 22.12 or newer. Run everything from the root folder.

```bash
npm start            # install, build the web app, load both files, serve on http://localhost:3000
npm test             # all tests (backend only, there are no frontend tests)
npm run typecheck    # both workspaces; neither the build nor the tests check types
npm run build        # web app only, the backend runs its TypeScript directly with tsx

npm test --workspace server -- src/summary.test.ts                  # one test file
npm test --workspace server -- src/summary.test.ts -t "part of name" # one test
```

To work on the frontend with live updates, run both of these. Vite sends `/api` to port 3000.

```bash
npm run dev --workspace server
npm run dev --workspace web
```

`PORT` and `DB_PATH` change the port and the database file. The default `money-dashboard.db` holds the user's own category corrections, so use another `DB_PATH` when trying things out. There is no linter.

## Rules

- Never edit the files in `data/`. Problems in them are handled in the importer. Never use real financial data.
- Money is a whole number of paise everywhere: money in is positive, money out is negative. Only `web/src/format.ts` turns it into rupees.
- A row that cannot be read is reported as skipped with a reason. It is never guessed or dropped silently. A repaired row says how in `repair_note`.
- Make one commit-sized change at a time, small enough to review and explain. Do not commit or push unless asked.
- Keep the tests in the repo, and keep them focused on the money numbers.
- Use simple English in the app, the comments and the documents.

## Backend (`server/src`)

**Import:** `importer/bank.ts` and `importer/card.ts` turn each file into the same shape (`importer/types.ts`). `merchants.ts` then gives one clean name per shop, `categorise.ts` picks a category, and `importer/index.ts` stores everything in one database transaction. It runs at every start and on `POST /api/imports`.

- Loading twice changes nothing, because `(source, source_id)` is unique. Rows already stored only get their `merchant` and `auto_category` worked out again, so a better rule also reaches old rows.
- `categorise.ts` tries its rules in order: bank description, then shop, then the card company's label, then "Other".
- The card file has the opposite sign (a charge is positive), so `card.ts` turns it around.

**Categories:** `transactions.auto_category` is the app's guess. The user's choice is in `category_overrides`, and an import never touches it. Undoing a correction switches the row off (`is_active = 0`) and does not delete it. Totals and lists read from the view `categorised_transactions`. A query on the `transactions` table would miss the corrections.

**Totals:** the `kind` in `categories.ts` decides how a row counts. Transfers and card bill payments are in no total, because the card file already lists what was bought. Investments are shown apart from expenses. Cash withdrawals and wallet top-ups are expenses, because the files do not show what that money bought. A refund makes expenses smaller.

**Changing the database:** `CREATE TABLE IF NOT EXISTS` does not change a table that is already there. A new column also needs a step like `addIsActiveColumn` in `db.ts`. The view is made again at every start.

**Tests** use an in-memory database and the real files in `data/`, with exact expected numbers. If a rule change moves a number, first find out why before changing the test.

## Frontend (`web/src`)

`App.tsx` holds the filters and the state shared by both screens, and `api.ts` makes all the requests. The types in `api.ts` are a second copy of the backend's, so change both together.

- The part after `#` in the address says which screen is open. There is no router.
- Raising `version` fetches everything again (after a reload, a correction or "Try again").
- Each screen has its own filters. A click in a chart replaces the filters on the transactions screen, and leaving that screen brings the user's own filters back (`chartControls`, `beforeChart`).
- While data loads, only the control that asked for it can be used (`isBlocked`). The skeleton shows only after `SLOW_MS`, so quick answers do not flicker.
- Recharts builds all bars again on every render, and then they grow again. That is why both charts are kept with `useMemo` and get their click handler through `useLatest`.
- `styles.css` wins over Mantine because Mantine is loaded from its `styles.layer.css` files. Keep the base font size on `body`: on `:root` it would change every `rem`.

## Design

The font, colours, shadows and timings are variables at the top of `styles.css`. Use them before adding a new one. Icons come from Phosphor. These points are decided, so keep them:

- No black ring around the filter buttons and menus. The open page number is violet.
- Income and expenses stay a bar chart. All expense categories are in one card, with the biggest one dark.
- An alert appears only after the new data is on the screen. It closes by itself and has no close button.
