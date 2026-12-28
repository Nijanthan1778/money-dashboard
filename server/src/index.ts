import { fileURLToPath } from "node:url";
import { buildApp } from "./app.ts";
import { openDb } from "./db.ts";
import { importFiles } from "./importer/index.ts";

const fromRoot = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const db = openDb(process.env.DB_PATH ?? fromRoot("money-dashboard.db"));

const dirs = { data: fromRoot("data"), web: fromRoot("web/dist") };

try {
  const result = importFiles(db, dirs.data);
  console.log(
    `Import: ${result.inserted} added (${result.repaired} repaired), ${result.duplicates} already stored or duplicated, ${result.skipped.length} skipped`,
  );
  for (const s of result.skipped) console.log(`  skipped ${s.source} ${s.row}: ${s.reason}`);
} catch (error) {
  // The app still starts, so the data from an earlier load can be used.
  console.error("Could not load the files, only the stored data is shown:", error);
}

const port = Number(process.env.PORT ?? 3000);
await buildApp(db, dirs).listen({ port, host: "127.0.0.1" });
console.log(`Money Dashboard is running at http://localhost:${port}`);
