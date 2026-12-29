<!-- DRAFT: rewrite each part in your own words, then delete this line. -->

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

- **Import** turns both files into one shape, gives each shop one name, picks a category and stores everything in one database transaction. It runs at every start and when the user clicks Reload.
- **SQLite** keeps the transactions and, in a separate table, the categories the user changed.
- **API** (Fastify) calculates all totals with SQL, and saves the categories the user changes. The money rules are only in the backend.
- **Dashboard** (React) shows what the API sends and never reads the files. It only works out small things from the totals, like Net and the share of the biggest category.

Money is a whole number of paise everywhere, so no amount is rounded.

## 2. What I found in the data

| Found | What I did |
|---|---|
| The card bill is in both files: ₹4,30,014.65 in 12 payments | Counted as a transfer, or this spending would be counted twice |
| A charge is positive in the card file, but money out in the bank file | Turned the card amounts around, so money out is always negative |
| Two bank lines and one card entry appear twice | Stored once, by their reference number or id |
| The date 31/02/2026 does not exist | Used the value date of the same line, 01/03/2026 |
| One amount is `--` | Worked it out from the balance before and after: ₹95.00 |
| The last bank line is a TOTAL | Not stored. A test checks that my sums match it exactly |
| One shop has many spellings: FRESH MART, freshmart, FRESHMART STORE 12 | Compared without spaces, capitals and store numbers |
| 26 card purchases and refunds have no label, and the bank has no categories at all | My own rules come first, the card label is only a fallback |

The result is 804 transactions. Two were repaired, and each says so in the list.

## 3. Five decisions

**1. SQLite, not PostgreSQL.** The app has one user and about 800 rows. SQLite needs no setup, so one command can start everything. PostgreSQL would need a separate server.

**2. A transaction is known by its source and id, and the stored one wins.** Loading twice adds nothing, because the database refuses a second row with the same id. If the same id comes with other details, I keep the stored row and report the new one. I rejected deleting everything and loading again, because a damaged file could then change old data without anyone noticing.

**3. The user's category is stored apart from my guess.** An import can improve the guess but never touches the user's choice. I rejected writing over the category in the transaction, because the next load could undo the correction. Going back to the first category switches the correction off instead of deleting it.

**4. The category decides how money counts, not only plus or minus.** Each category is income, expense, transfer or investment. Transfers are in no total. A refund makes its category smaller and is not income. I rejected counting all money in as income, because own transfers, refunds and card payments would make both totals too high.

**5. Fixed rules for categories, not AI.** The order is: words in the bank text, then the shop, then the card label, then "Other". I can explain every result, it is the same each time, and it needs no outside service. The price is that the list of shops is fixed in the code, so a new shop must be added by hand.

## 4. What is weak, and what I would change first

- **No login.** Everyone who opens the app sees the same data.
- **New shops.** A shop that is not in my list and has no card label becomes "Other". A correction changes one transaction, not all of that shop.
- **Skipped rows are only shown in the terminal at the start.** Reload does not show them on the page.
- **Rows are never removed.** If a transaction disappears from the file, it stays in the database.
- **Loading blocks the server**, and the search reads every row. Both are fine for 800 rows, not for millions.
- **No automatic tests for the frontend.** The screens were checked in the browser, by me and by the AI, but nothing repeats these checks after a change.

**With many users I would first add login and an owner for every row, and move to PostgreSQL.** Without that, people would see each other's money. After that, I would load files in the background.

## Assumptions

- The monthly mutual fund payment (₹1,20,000 in the year) is an investment, not an expense. It has its own card.
- Cash withdrawals and wallet top-ups are expenses, because the files do not show what the money bought.
- Money from friends pays back shared costs, so it lowers "Friends & family". That is why October 2026 shows −₹50.
- An amount that cannot be read or worked out is reported, never guessed.
- The small line in each status card has one point for each month, and its period is written under it, so the user understands it. For one chosen month it shows the whole year, with a dot on that month.
- The look follows the design file you sent, without its travel features.
