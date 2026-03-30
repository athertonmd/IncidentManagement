import { pool } from '../db/client.js';

interface AuditEntry {
  incidentId: string;
  action: string;
  actorId: string;
  actorName: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  await pool.query(
    `INSERT INTO audit_logs (incident_id, action, actor_id, actor_name, target_type, target_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      entry.incidentId,
      entry.action,
      entry.actorId,
      entry.actorName,
      entry.targetType,
      entry.targetId,
      JSON.stringify(entry.metadata ?? {}),
    ],
  );
}
