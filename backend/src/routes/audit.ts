import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';

const router = Router();

// GET /incidents/:id/audit — returns audit log entries sorted newest first
router.get('/:id/audit', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      `SELECT id, incident_id, action, actor_id, actor_name, target_type, target_id, metadata, created_at
       FROM audit_logs
       WHERE incident_id = $1
       ORDER BY created_at DESC`,
      [id],
    );

    res.json(
      result.rows.map((r) => ({
        id: r.id,
        incidentId: r.incident_id,
        action: r.action,
        actorId: r.actor_id,
        actorName: r.actor_name,
        targetType: r.target_type,
        targetId: r.target_id,
        metadata: r.metadata,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    next(err);
  }
});

export default router;
