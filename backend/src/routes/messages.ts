import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const createMessageSchema = z.object({
  recipientType: z.enum(['agent', 'group']),
  recipientId: z.string().min(1),
  body: z.string().min(1),
});

async function resolveUser(cognitoSub: string) {
  const result = await pool.query('SELECT id, display_name FROM users WHERE cognito_sub = $1', [cognitoSub]);
  if (result.rows.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'User record not found');
  return result.rows[0] as { id: string; display_name: string };
}

function mapMessage(row: Record<string, unknown>) {
  return {
    id: row.id,
    incidentId: row.incident_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    recipientType: row.recipient_type,
    recipientId: row.recipient_id,
    body: row.body,
    createdAt: row.created_at,
  };
}

// POST /incidents/:id/messages
router.post('/:id/messages', validate(createMessageSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { recipientType, recipientId, body } = req.body as z.infer<typeof createMessageSchema>;
    const actor = await resolveUser(req.user!.sub);

    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'INSERT INTO internal_messages (incident_id, sender_id, sender_name, recipient_type, recipient_id, body) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, incident_id, sender_id, sender_name, recipient_type, recipient_id, body, created_at',
      [id, actor.id, actor.display_name, recipientType, recipientId, body],
    );

    res.status(201).json(mapMessage(result.rows[0] as Record<string, unknown>));
  } catch (err) {
    next(err);
  }
});

// GET /incidents/:id/messages
router.get('/:id/messages', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { recipientType, recipientId } = req.query as { recipientType?: string; recipientId?: string };

    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    let query = 'SELECT id, incident_id, sender_id, sender_name, recipient_type, recipient_id, body, created_at FROM internal_messages WHERE incident_id = $1';
    const params: unknown[] = [id];

    if (recipientType) {
      params.push(recipientType);
      query += ` AND recipient_type = $${params.length}`;
    }
    if (recipientId) {
      params.push(recipientId);
      query += ` AND recipient_id = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows.map((r) => mapMessage(r as Record<string, unknown>)));
  } catch (err) {
    next(err);
  }
});

export default router;
