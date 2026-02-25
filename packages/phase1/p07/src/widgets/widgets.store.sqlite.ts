import type { Widget } from "./widgets.types";
import type { SqliteDb } from "../db/sqlite";

export type WidgetsSqliteStoreDeps = {
  db: SqliteDb;
  idGen: { nextId: () => string };
  clock: { nowISO: () => string };
};

export type WidgetsListResult = {
  items: Widget[];
  total: number;
  limit: number;
  offset: number;
};

type WidgetRow = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

function toWidget(r: WidgetRow): Widget {
  return {
    id: r.id,
    name: r.name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createWidgetsSqliteStore(deps: WidgetsSqliteStoreDeps) {
  const insertStmt = deps.db.prepare(
    "INSERT INTO widgets (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)",
  );

  const selectByIdStmt = deps.db.prepare(
    "SELECT id, name, created_at, updated_at FROM widgets WHERE id = ?",
  );

  const countStmt = deps.db.prepare("SELECT COUNT(*) AS count FROM widgets");

  const listStmt = deps.db.prepare(
    "SELECT id, name, created_at, updated_at FROM widgets ORDER BY rowid ASC LIMIT ? OFFSET ?",
  );

  const updateStmt = deps.db.prepare(
    "UPDATE widgets SET name = ?, updated_at = ? WHERE id = ?",
  );

  const deleteStmt = deps.db.prepare("DELETE FROM widgets WHERE id = ?");

  function create(name: string): Widget {
    const now = deps.clock.nowISO();
    const id = deps.idGen.nextId();

    insertStmt.run(id, name, now, now);

    const row = selectByIdStmt.get(id) as WidgetRow | undefined;
    if (!row) throw new Error("Insert failed");
    return toWidget(row);
  }

  function list(limit: number, offset: number): WidgetsListResult {
    const totalRow = countStmt.get() as { count: number };
    const rows = listStmt.all(limit, offset) as WidgetRow[];
    return {
      items: rows.map(toWidget),
      total: totalRow.count,
      limit,
      offset,
    };
  }

  function getById(id: string): Widget | null {
    const row = selectByIdStmt.get(id) as WidgetRow | undefined;
    return row ? toWidget(row) : null;
  }

  function update(id: string, patch: { name?: string }): Widget | null {
    const existing = getById(id);
    if (!existing) return null;

    if (typeof patch.name !== "string" || patch.name === existing.name) {
      return existing;
    }

    const now = deps.clock.nowISO();
    updateStmt.run(patch.name, now, id);

    return getById(id);
  }

  function remove(id: string): boolean {
    const info = deleteStmt.run(id);
    return info.changes > 0;
  }
  return { create, list, getById, update, remove };
}
