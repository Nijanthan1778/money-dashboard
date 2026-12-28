import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import type { Db } from "./db.ts";
import { getSummary } from "./summary.ts";

export function buildApp(db: Db, webDir: string) {
  const app = Fastify();
  app.get("/api/summary", () => getSummary(db));
  app.register(fastifyStatic, { root: webDir });
  return app;
}
