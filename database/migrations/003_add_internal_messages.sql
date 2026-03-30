-- Migration: 003_add_internal_messages.sql
-- Adds the internal_messages table for IM-to-agent/group messaging

CREATE TABLE internal_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id),
  sender_name TEXT NOT NULL,
  recipient_type TEXT NOT NULL CHECK (recipient_type IN ('agent', 'group')),
  recipient_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_internal_messages_incident_id ON internal_messages(incident_id);
CREATE INDEX idx_internal_messages_recipient ON internal_messages(recipient_type, recipient_id);
