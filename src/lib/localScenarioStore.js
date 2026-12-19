/**
 * Clearly Separated Local Development Scenario Store
 * --------------------------------------------------
 * Used ONLY when:
 *   1. Neon PostgreSQL DATABASE_URL is NOT configured yet, AND
 *   2. We are running in local development (NODE_ENV !== "production").
 *
 * In production (Vercel), CloudWise stays strictly stateless and uses
 * Neon PostgreSQL exclusively. Never rely on this file in production.
 */

import fs from "node:fs";
import path from "node:path";

const STORE_DIR = path.join(process.cwd(), ".local-dev");
const STORE_FILE = path.join(STORE_DIR, "scenarios.json");

export function isLocalDevStoreEnabled() {
  return process.env.NODE_ENV !== "production";
}

function readAll() {
  try {
    if (!fs.existsSync(STORE_FILE)) return [];
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(rows) {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(rows, null, 2), "utf8");
}

export function localListScenarios() {
  return readAll().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function localFindScenario(identifier) {
  return (
    readAll().find(
      (row) => row.id === identifier || row.share_code === identifier
    ) || null
  );
}

export function localCreateScenario(record) {
  const rows = readAll();
  const now = new Date().toISOString();
  const created = {
    id: crypto.randomUUID(),
    ...record,
    created_at: now,
    updated_at: now,
  };
  rows.unshift(created);
  writeAll(rows);
  return created;
}

export function localUpdateScenario(identifier, updates) {
  const rows = readAll();
  const idx = rows.findIndex(
    (r) => r.id === identifier || r.share_code === identifier
  );
  if (idx === -1) return null;
  const updated = {
    ...rows[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  rows[idx] = updated;
  writeAll(rows);
  return updated;
}

export function localDeleteScenario(identifier) {
  const rows = readAll();
  const idx = rows.findIndex(
    (r) => r.id === identifier || r.share_code === identifier
  );
  if (idx === -1) return false;
  rows.splice(idx, 1);
  writeAll(rows);
  return true;
}
