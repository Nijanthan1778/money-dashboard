# AI notes

## Tools I used

- **Claude Code** (desktop app, model Claude Opus 5.6). It wrote most of the code, the tests and the first drafts of the documents, step by step, from my instructions. The plugins and skills I used with it are listed below.
- **ChatGPT and a second Claude Code session**: a second opinion on the plan, and two code reviews. I gave their findings to the main session and asked which ones were worth fixing.

I reviewed each change, asked about the parts I did not understand and made every commit myself. Claude Code also tested the screens in its built-in browser, and I checked them again myself.

## What I decided before asking

- The stack: React, TypeScript, Node and SQLite. I asked only if it fits.
- Understand the assignment and agree on a plan first, and write code after that.
- The screens must not look like a typical AI-made page.

## What I decided on the way

- **Small commits instead of big phases**, so I can review and explain each one.
- **Undoing a correction must not delete it.** The AI used `DELETE`. I suggested an `is_active` column, so the row stays.
- **Categories in their own table.** I asked if the categories are stored in a separate master table, and later I suggested to link them with an id. The AI explained that the name is enough for a small, fixed list, so I kept the name. If users could rename categories, I would use an id.
- **Same reference number with other details:** the AI said this assignment does not need a fix, because it never happens in these files. First I agreed. Then I had it fixed anyway, because a payment must not disappear without a message.
- **Bar charts.** I tried wave charts and went back to bars.
- **Filters:** each screen has its own. Filters set by a click in a chart are cleared when I leave the screen, but filters I chose myself stay.
- **One month chosen:** the small line in the cards shows the whole year, with a dot on that month.
- **The status cards show their period.** I noticed that a user cannot know what the small lines stand for, so I suggested to explain it in the card. Now the first and the last month are written under each line.

## Plugins I used

I decided where a plugin was needed. The main place was the design, because I did not want a screen that looks AI-made. I described this need, and the AI recommended `frontend-design`.

I used it only at the start. It gave two design ideas, and I rejected both. Later I got the HTML design file as a reference, and from then on the screens follow that file: its font, colours, spacing and animations.

| Plugin or skill | Used for |
|---|---|
| `frontend-design` (plugin from Anthropic) | The first two design ideas. The final screens do not use them |
| `dataviz` (built into Claude Code) | The first version of the charts |
| `init` (built into Claude Code) | Writing `CLAUDE.md`, so the rules from our chat are also in the project |

**Not used:**

- **Superpowers**, for planning. The AI recommended it. I asked if it is too much for this app, the AI agreed, and I skipped it.
- **A finance plugin.** I asked for one, but clear rules and tests are safer for the money calculations.
- **Unslop, Ponytail, Karpathy Skills, Playwright MCP and Supabase MCP.** They were in a list of plugins I looked at, but this project did not need them.
- **The Postman plugin.** I tested the API with the normal Postman app.

## Other ideas from the AI

| Idea | My decision |
|---|---|
| Show the mutual fund payments as investments, and count cash and wallet money as expenses | Accepted, after I asked for the reasons |
| Use one API call for all totals, so the cards and the charts always agree | Accepted |
| Compare shop names in a simple form, but keep a misspelled name as its own shop | Accepted |
| Give all category bars the same colour, because four colours meant nothing | Accepted. Only the biggest bar is darker |
| Keep the open screen in the address (`#transactions`), so refresh and Back work | Accepted, after I asked why |
| Leave out the travel parts of the design file, such as the map and the weather | Accepted |
| Make the dashboard look like a red Indian account book | Rejected. I wanted status cards and a normal bar chart |
| Call the app Kanakku, Hisaab or Paisa | Rejected. I kept the name from the assignment |

## My main instructions

The most important ones, rewritten in clear English. They are not my exact messages, but they ask for the same things.

1. **Plan and stack**

   > Before you write any code, give me a development plan in phases. I suggest React, TypeScript, Node and SQLite. Does this stack fit the project?

2. **Way of working**

   > Work commit by commit, not phase by phase. Make the changes, but do not commit them.

3. **Shop names**

   > Your changes for shop names are based on these two files only. How will the app handle a new name, or the same name with small differences, in another file?

4. **Category corrections**

   > When the user undoes a correction, can we switch it off with an `is_active` column instead of deleting the row?

## One place where the AI was wrong

**What was wrong:** the first version of the shop names was made from the spellings in these two files. It knew `FRESHMART STORE 12`, but `FRESHMART STORE 15` or a new shop written as `BIGBAZAAR` and `BIG BAZAAR` would have become different shops.

**How I noticed:** I read the change and asked what happens when another file has a new name. The AI then tried made-up names, and several of them failed.

**The fix:** names are now compared in a simple form, without spaces, capitals, symbols and store numbers. Tests check this with shops that are not in the files.

Two more, found later:

- The Reload button jumped for a moment, because its text changed and changed back too fast to read. I saw it when I tested without a slow network.
- The AI's final review said everything passed, but in October 2026 a category total of −₹50 moved all the bars in the chart. A second review found it.
