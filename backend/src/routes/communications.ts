import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { writeAuditLog } from '../services/auditService.js';

const router = Router();

const ALLOWED_COMM_TRANSITIONS: Record<string, string[]> = {
  not_started: ['sent'],
  sent: ['acknowledged', 'failed'],
  acknowledged: [],
  failed: ['not_started'],
};

const createCommSchema = z.object({
  recipientType: z.enum(['traveller', 'client']),
  recipientId: z.string().min(1),
  channel: z.enum(['phone', 'email', 'sms', 'chat']),
  taskId: z.string().uuid().optional(),
});

const updateCommSchema = z.object({
  status: z.enum(['not_started', 'sent', 'acknowledged', 'failed']),
});

async function resolveUser(cognitoSub: string) {
  const result = await pool.query('SELECT id, display_name FROM users WHERE cognito_sub = $1', [cognitoSub]);
  if (result.rows.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'User record not found');
  return result.rows[0] as { id: string; display_name: string };
}

function mapComm(row: Record<string, unknown>) {
  return {
    id: row.id,
    incidentId: row.incident_id,
    taskId: row.task_id ?? null,
    recipientType: row.recipient_type,
    recipientId: row.recipient_id,
    channel: row.channel,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /incidents/:id/communications
router.get('/:id/communications', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'SELECT id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at FROM communications WHERE incident_id = $1 ORDER BY created_at DESC',
      [id],
    );
    res.json(result.rows.map(mapComm));
  } catch (err) {
    next(err);
  }
});

// POST /incidents/:id/communications
router.post('/:id/communications', validate(createCommSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { recipientType, recipientId, channel, taskId } = req.body as z.infer<typeof createCommSchema>;
    const actor = await resolveUser(req.user!.sub);

    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'INSERT INTO communications (incident_id, task_id, recipient_type, recipient_id, channel, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at',
      [id, taskId ?? null, recipientType, recipientId, channel, 'not_started'],
    );
    const comm = result.rows[0] as Record<string, unknown>;

    await writeAuditLog({ incidentId: id, action: 'communication_created', actorId: actor.id, actorName: actor.display_name, targetType: 'communication', targetId: comm.id as string, metadata: { recipientType, recipientId, channel, taskId: taskId ?? null } });

    res.status(201).json(mapComm(comm));
  } catch (err) {
    next(err);
  }
});

// PATCH /incidents/:id/communications/:commId
router.patch('/:id/communications/:commId', validate(updateCommSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, commId } = req.params;
    const { status: newStatus } = req.body as z.infer<typeof updateCommSchema>;
    const actor = await resolveUser(req.user!.sub);

    const commResult = await pool.query(
      'SELECT id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at FROM communications WHERE id = $1 AND incident_id = $2',
      [commId, id],
    );
    if (commResult.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Communication not found');

    const current = commResult.rows[0] as Record<string, unknown>;
    const currentStatus = current.status as string;

    if (newStatus !== currentStatus) {
      const allowed = ALLOWED_COMM_TRANSITIONS[currentStatus] ?? [];
      if (!allowed.includes(newStatus)) {
        throw new AppError(422, 'INVALID_TRANSITION', `Cannot transition communication from '${currentStatus}' to '${newStatus}'`);
      }
    }

    const updatedResult = await pool.query(
      'UPDATE communications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at',
      [newStatus, commId],
    );

    await writeAuditLog({ incidentId: id, action: 'communication_status_changed', actorId: actor.id, actorName: actor.display_name, targetType: 'communication', targetId: commId, metadata: { previousStatus: currentStatus, newStatus } });

    res.json(mapComm(updatedResult.rows[0] as Record<string, unknown>));
  } catch (err) {
    next(err);
  }
});

export default router;
