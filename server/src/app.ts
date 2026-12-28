import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { CATEGORIES, type CategoryName } from "./categories.ts";
import { correctCategory } from "./corrections.ts";
import type { Db } from "./db.ts";
import { filterSchema, type Filters } from "./filters.ts";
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

export function buildApp(db: Db, webDir: string) {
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

  app.patch<{ Params: { id: number }; Body: { category: CategoryName } }>(
    "/api/transactions/:id/category",
    { schema: correctCategorySchema },
    (request, reply) => {
      const choice = correctCategory(db, request.params.id, request.body.category);
      return choice ?? reply.code(404).send({ message: "This transaction does not exist" });
    },
  );

  app.register(fastifyStatic, { root: webDir });
  return app;
}
