-- CloudWise – Cloud Service Model and Cost Advisor
-- Run this script once in your Neon PostgreSQL SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS scenarios (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_code             VARCHAR(16) UNIQUE NOT NULL,
  name                   VARCHAR(120) NOT NULL,
  description            TEXT DEFAULT '',
  -- Validated workload input JSON (matches POST /api/estimate request body)
  inputs                 JSONB NOT NULL,
  -- Computed snapshot from estimator (so shared links load reproducibly)
  estimate_result        JSONB NOT NULL,
  -- Denormalized summary columns for fast dashboard queries & sorting
  recommended_service    VARCHAR(20) NOT NULL,
  recommended_deployment VARCHAR(30) NOT NULL,
  cheapest_model         VARCHAR(30) NOT NULL,
  cheapest_monthly_cost  NUMERIC(14, 2) NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
  ON scenarios (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_scenarios_share_code
  ON scenarios (share_code);
