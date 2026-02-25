import request from "supertest";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

function makeIdGen() {
  let n = 0;
  return { nextId: () => `w_${++n}` };
}

function makeClock(times: string[]) {
  let i = 0;
  return {
    nowISO: () => times[Math.min(i++, times.length - 1)],
  };
}

function buildTestApp() {
  const idGen = makeIdGen();
  const clock = makeClock([
    "2026-02-17T00:00:00.000Z",
    "2026-02-17T00:00:01.000Z",
    "2026-02-17T00:00:02.000Z",
  ]);

  const dbFilename = path.join(os.tmpdir(), `p07-${randomUUID()}.sqlite`);
  const migrationsDir = path.resolve(process.cwd(), "src/db/migrations");

  const app = createApp({
    db: { filename: dbFilename, migrationsDir },
    widgets: { idGen, clock },
  });

  const cleanup = () => {
    (app.locals.db as any).close?.();
    fs.rmSync(dbFilename, { force: true });
  };

  return { app, cleanup };
}

describe("P04 request-id", () => {
  it("echoes x-request-id when provided", async () => {
    const { app, cleanup } = buildTestApp();
    try {
      const res = await request(app)
        .get("/health")
        .set("x-request-id", "abc-123");

      expect(res.status).toBe(200);
      expect(res.headers["x-request-id"]).toBe("abc-123");
    } finally {
      cleanup();
    }
  });

  it("generates x-request-id when missing", async () => {
    const { app, cleanup } = buildTestApp();
    try {
      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      const rid = res.headers["x-request-id"];
      expect(typeof rid).toBe("string");
      expect(rid.length).toBeGreaterThan(0);

      // Optional: UUID v4-ish shape (keep test deterministic)
      expect(rid).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    } finally {
      cleanup();
    }
  });
});
