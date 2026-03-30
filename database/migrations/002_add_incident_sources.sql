-- Migration: 002_add_incident_sources.sql
-- Adds the incident_sources table for tracking external data sources

CREATE TABLE incident_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  ai_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_incident_sources_incident_id ON incident_sources(incident_id);
