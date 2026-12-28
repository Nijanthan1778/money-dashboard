# Money Dashboard

A small full-stack app that turns a bank account export and a credit card export into one dashboard: income and expenses per month, expenses by category, and a searchable list of transactions. All data is made up.

<!-- Video: add the link here, for example: [Watch the demo (5 minutes)](https://...) -->

## Start

You need Node.js 22.12 or newer. Nothing else: no account, no key, no database to set up.

```bash
npm start
```

Then open http://localhost:3000.

The command installs the packages, builds the web app, loads both files from `data/` into a SQLite database and starts the server. If port 3000 is already in use, choose another one (macOS and Linux):

```bash
PORT=3005 npm start
```

## What you can do

- **Dashboard:** see the totals and both charts, for all accounts or one, and for any period.
- **Click a month or a category** to open exactly the transactions behind that bar.
- **Transactions:** filter, search by description or shop, and page through the list.
- **Correct a category** in the list. A violet dot marks the ones you changed. Your choice stays after a page refresh, a reload of the files and a restart.
- **Reload** loads both files again. The same transaction is never stored twice, so no number changes.

Rows that cannot be loaded are listed in the terminal at the start, with the reason.

Your corrections are stored in `money-dashboard.db` in the root folder. To start again without them, stop the app and delete the files that start with `money-dashboard.db`.

## Test

Run `npm start` or `npm install` once before these.

```bash
npm test
```

```bash
npm run typecheck
```

The tests load the real files from `data/` and compare the totals with exact amounts.

## How it is built

| Part | Folder | Made with |
|---|---|---|
| Data files | `data/` | The two exports, not changed |
| Backend | `server/` | TypeScript, Fastify, SQLite |
| Frontend | `web/` | TypeScript, React, Vite, Recharts, Mantine |

The frontend gets all its data from the backend:

| Request | What it does |
|---|---|
| `GET /api/summary` | Totals, months and categories |
| `GET /api/transactions` | One page of the list, with filters and search |
| `PATCH /api/transactions/:id/category` | Saves the category the user chose |
| `POST /api/imports` | Loads both files again |
| `GET /api/imports/latest` | When the files were last loaded |
| `GET /api/categories` | The list of categories |
