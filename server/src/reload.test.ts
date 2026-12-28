import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.ts";
import { openDb, type Db } from "./db.ts";
import type { ImportSummary } from "./importer/index.ts";
import { getSummary } from "./summary.ts";

const realFiles = fileURLToPath(new URL("../../data", import.meta.url));
let data: string; // a copy, so a test can break a file
let db: Db;
let app: ReturnType<typeof buildApp>;

beforeEach(() => {
  data = mkdtempSync(join(tmpdir(), "money-dashboard-"));
  cpSync(realFiles, data, { recursive: true });
  db = openDb(":memory:");
  app = buildApp(db, { data, web: data });
});

afterEach(() => {
  rmSync(data, { recursive: true });
  vi.restoreAllMocks();
});

const reload = () => app.inject({ method: "POST", url: "/api/imports" });
const latest = async () => (await app.inject("/api/imports/latest")).json();

describe("loading the files from the dashboard", () => {
  it("adds nothing and changes no number the second time", async () => {
    expect((await reload()).json<ImportSummary>().inserted).toBe(804);
    const before = getSummary(db);
    expect((await reload()).json<ImportSummary>().inserted).toBe(0);
    expect(getSummary(db)).toEqual(before);
  });

  it("tells when the files were last loaded", async () => {
    expect(await latest()).toEqual({ finishedAt: null });
    const { finishedAt } = (await reload()).json<ImportSummary>();
    expect(await latest()).toEqual({ finishedAt });
  });

  it("changes nothing when a file is broken", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await reload();
    const before = { summary: getSummary(db), latest: await latest() };
    writeFileSync(join(data, "credit-card.json"), "{ broken");

    const response = await reload();
    expect(response.statusCode).toBe(500);
    expect(response.json().message).toContain("has not changed");
    expect({ summary: getSummary(db), latest: await latest() }).toEqual(before);
  });
});
