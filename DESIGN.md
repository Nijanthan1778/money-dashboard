# Design

## 1. The system

```mermaid
flowchart LR
  A[bank-account.csv] --> C
  B[credit-card.json] --> C
  subgraph Backend
    C[Import: read, repair, name, categorise] --> D[(SQLite)]
    D <--> E[API]
  end
  E <--> F[React dashboard]
```

- **Import** converts both files into one format, standardises merchant names, assigns categories and stores the data in one database transaction. It runs at startup and when the user clicks Reload.
- **SQLite** stores transactions and, in a separate table, the user's category corrections.
- **API** (Fastify) calculates all totals using SQL and saves category changes.
- **Dashboard** (React) displays data from the API and never reads the files directly. It handles small calculations such as Net and category percentages.

All amounts are stored as integer paise to avoid rounding problems.

## 2. What I found in the data

| Found | What I did |
|---|---|
| The card bill appears in both files: ₹4,30,014.65 across 12 payments. | Treated it as a transfer to avoid counting the same spending twice. |
| Card purchases are positive numbers, while the bank uses separate Debit and Credit columns. | Stored money out as negative and money in as positive for both files. |
| Two bank lines and one card entry appear twice. | Stored each transaction only once, using its reference number or ID. |
| The date 31/02/2026 does not exist. | Used the value date of the same transaction, 01/03/2026. |
| One amount is `--`. | Calculated the missing ₹95 from the previous and current balances. |
| The last bank row is a TOTAL. | Skipped it and used it to check that my imported totals matched. |
| One shop has different spellings, such as FRESH MART and FRESHMART STORE 12. | Compared names without spaces, capitals and store numbers. |
| 26 card purchases and refunds have no label, and bank transactions have no categories. | Used my own categorisation rules first, with the card label as a fallback. |

The database contains 804 transactions. Two were repaired, and the list marks both.

## 3. Five decisions

**1. SQLite instead of PostgreSQL:** I chose SQLite because the app has one user and around 800 transactions. It needs no separate database server and is easy to set up. PostgreSQL would be more suitable if the app needed to support multiple users.

**2. Avoiding duplicate transactions:** I identify transactions using their source and ID. If the same transaction is imported again, the existing record is kept. If the same ID comes with different details, I keep the stored record and report the incoming conflict. I rejected deleting everything and importing again because a damaged file could affect existing data.

**3. Keeping user category changes separate:** I store the user's category correction separately from the automatically assigned category. This prevents reimporting from overwriting the user's choice. When a correction is undone, I use an `is_active` flag instead of deleting the record. This keeps the last correction in the database.

**4. Using transaction types for financial calculations:** I don't decide whether something is income or expense based only on its amount. Each category has a type (income, expense, transfer or investment) in a separate `categories` table. Transactions link to it by name, because the list is fixed. If users could rename categories, I would use an id. Transfers are excluded from income and expense totals. Refunds reduce spending instead of being counted as income. This avoids wrong totals from card payments and own transfers.

**5. Using fixed rules for categorisation instead of AI:** I use the bank transaction description first, followed by the merchant name and card label. If nothing matches, the transaction goes under Other. I chose this because the results are predictable and easy to explain. The limitation is that new merchants may need additional rules.

## 4. What is weak, and what I would change first

- **No login:** Everyone who opens the app sees the same data.
- **New shops:** Unknown merchants may be placed under Other. A category correction currently applies to one transaction, not all transactions from that merchant.
- **Skipped rows:** They are shown in the terminal when the app starts, not on the dashboard.
- **Removed transactions:** If a transaction disappears from the file, it stays in the database.
- **Performance:** Loading blocks the server, and searching reads every row. This is fine for 800 transactions but may become slow with millions.
- **Frontend testing:** No automated tests. The AI and I checked the screens in the browser.

If more people used the application, I would first add login and associate every transaction with its user. I would also move to PostgreSQL to support multiple users. After that, I would move file importing to background jobs so it doesn't block the server.

## Assumptions

- I treated mutual fund payments (₹1,20,000 in the year) as investments rather than expenses.
- I treated cash withdrawals and wallet top-ups as expenses because the files don't show what the money was used for.
- I treated money received from friends as repayments of shared expenses, so it reduces the Friends & family category. This is why October 2026 shows −₹50.
- If an amount cannot be read or calculated, I report it instead of guessing.
- The small line in each status card shows one point for each month, and its first and last month are written below it.
- I followed the supplied design but left out its travel features, such as maps.