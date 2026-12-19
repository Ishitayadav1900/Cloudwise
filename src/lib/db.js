/**
 * Neon PostgreSQL helper using @neondatabase/serverless.
 *
 * Notice how this degrades gracefully if DATABASE_URL is not configured yet:
 * - Local UI development works smoothly without crashing.
 * - GET /health reports database: "unconfigured" instead of throwing.
 * - Scenario API routes return a helpful 503 JSON message with setup steps.
 */

import { neon } from "@neondatabase/serverless";

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.startsWith("postgres"));
}

export function getSql() {
  if (!isDatabaseConfigured()) {
    const error = new Error(
      "DATABASE_URL is not configured. Add your Neon PostgreSQL connection string to .env.local and run db/schema.sql."
    );
    error.code = "DB_NOT_CONFIGURED";
    throw error;
  }
  return neon(process.env.DATABASE_URL);
}

/**
 * Generates a short URL-friendly share code (8 alphanumeric characters).
 * Used for shareable scenario links like /share/ab12cd34.
 */
export function generateShareCode(length = 8) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}
