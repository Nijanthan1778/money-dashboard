import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { CATEGORIES, type CategoryName } from "./categories.ts";
import { correctCategory } from "./corrections.ts";
import type { Db } from "./db.ts";
import { filterSchema, type Filters } from "./filters.ts";
import { importFiles, lastImport } from "./importer/index.ts";
import { getSummary } from "./summary.ts";
import { listSchema, listTransactions, type ListQuery } from "./transactions.ts";

// Fastify answers 400 by itself when a request does not match its schema.
const correctCategorySchema = {
  params: {
    type: "object",
    properties: { id: { type: "integer" } },
  },
  body: {
    type: "object",
    required: ["category"],
    properties: { category: { enum: CATEGORIES.map((c) => c.name) } },
  },
};

export function buildApp(db: Db, dirs: { data: string; web: string }) {
  const app = Fastify();

  app.get<{ Querystring: Filters }>(
    "/api/summary",
    { schema: { querystring: filterSchema } },
    (request) => getSummary(db, request.query),
  );

  app.get<{ Querystring: ListQuery }>(
    "/api/transactions",
    { schema: { querystring: listSchema } },
    (request) => listTransactions(db, request.query),
  );

  app.get("/api/categories", () => CATEGORIES);

  app.get("/api/imports/latest", () => lastImport(db));

  app.post("/api/imports", (_request, reply) => {
    try {
      return importFiles(db, dirs.data);
    } catch (error) {
      console.error("Could not load the files:", error);
      return reply
        .code(500)
        .send({ message: "The files could not be loaded. Your data has not changed." });
    }
  });

  app.patch<{ Params: { id: number }; Body: { category: CategoryName } }>(
    "/api/transactions/:id/category",
    { schema: correctCategorySchema },
    (request, reply) => {
      const choice = correctCategory(db, request.params.id, request.body.category);
      return choice ?? reply.code(404).send({ message: "This transaction does not exist" });
    },
  );

  app.register(fastifyStatic, { root: dirs.web });
  return app;
}
