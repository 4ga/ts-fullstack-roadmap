import express from "express";
import { randomUUID } from "node:crypto";
import { requestId } from "./middleware/requestId";
import { notFound } from "./middleware/notFound";
import { errorHandler } from "./middleware/errorHandler";
import exampleRoutes from "./routes/example.routes";
import { requestLogger } from "./middleware/requestLogger";
import { widgetsRouter } from "./widgets/widgets.router";
import { createWidgetsSqliteStore } from "./widgets/widgets.store.sqlite";
import { openDb } from "./db/sqlite";
import { migrate } from "./db/migrate";
import path from "node:path";

export type AppDeps = {
  db: { filename: string; migrationsDir: string };
  widgets: { idGen: { nextId: () => string }; clock: { nowISO: () => string } };
};

export function createApp(deps: AppDeps) {
  const app = express();

  // DB boot (open + migrate)
  const db = openDb(deps.db.filename);
  migrate(db, deps.db.migrationsDir);
  app.locals.db = db; // allows tests to close/cleanup

  const widgetsStore = createWidgetsSqliteStore({
    db,
    idGen: deps.widgets.idGen,
    clock: deps.widgets.clock,
  });

  // middleware order
  app.use(express.json());
  app.use(requestId());
  app.use(requestLogger());

  // routes
  app.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));
  app.use("/example", exampleRoutes);
  app.use("/widgets", widgetsRouter(widgetsStore));

  if (process.env.NODE_ENV === "test") {
    app.get("/__test__/boom", () => {
      throw new Error("boom");
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export const app = createApp({
  db: {
    filename: process.env.SQLITE_DB_FILE ?? "dev.sqlite",
    migrationsDir: path.resolve(process.cwd(), "src/db/migrations"),
  },
  widgets: {
    idGen: { nextId: () => randomUUID() },
    clock: { nowISO: () => new Date().toISOString() },
  },
});
