import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { writeAuditLog } from '../services/auditService.js';

const router = Router();

const createSourceSchema = z.object({
  sourceName: z.string().min(1),
  sourceUrl: z.string().url(),
  aiSummary: z.string().min(1),
});

const updateSourceSchema = z.object({
  sourceName: z.string().min(1).optional(),
  sourceUrl: z.string().url().optional(),
  aiSummary: z.string().min(1).optional(),
}).refine(
  (d) => d.sourceName !== undefined || d.sourceUrl !== undefined || d.aiSummary !== undefined,
  { message: 'At least one of sourceName, sourceUrl, or aiSummary must be provided' },
);

async function resolveUser(cognitoSub: string) {
  const result = await pool.query('SELECT id, display_name FROM users WHERE cognito_sub = $1', [cognitoSub]);
  if (result.rows.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'User record not found');
  return result.rows[0] as { id: string; display_name: string };
}

function mapSource(row: Record<string, unknown>) {
  return {
    id: row.id,
    incidentId: row.incident_id,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    aiSummary: row.ai_summary,
    createdAt: row.created_at,
  };
}

// GET /incidents/:id/sources
router.get('/:id/sources', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'SELECT id, incident_id, source_name, source_url, ai_summary, created_at FROM incident_sources WHERE incident_id = $1 ORDER BY created_at DESC',
      [id],
    );
    res.json(result.rows.map(mapSource));
  } catch (err) {
    next(err);
  }
});

// POST /incidents/:id/sources
router.post('/:id/sources', validate(createSourceSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { sourceName, sourceUrl, aiSummary } = req.body as z.infer<typeof createSourceSchema>;
    const actor = await resolveUser(req.user!.sub);

    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'INSERT INTO incident_sources (incident_id, source_name, source_url, ai_summary) VALUES ($1, $2, $3, $4) RETURNING id, incident_id, source_name, source_url, ai_summary, created_at',
      [id, sourceName, sourceUrl, aiSummary],
    );
    const source = result.rows[0] as Record<string, unknown>;

    await writeAuditLog({ incidentId: id, action: 'incident_updated', actorId: actor.id, actorName: actor.display_name, targetType: 'source', targetId: source.id as string, metadata: { operation: 'source_added', sourceName } });

    res.status(201).json(mapSource(source));
  } catch (err) {
    next(err);
  }
});

// PATCH /incidents/:id/sources/:sourceId
router.patch('/:id/sources/:sourceId', validate(updateSourceSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, sourceId } = req.params;
    const updates = req.body as z.infer<typeof updateSourceSchema>;

    const setClauses: string[] = [];
    const params: unknown[] = [];
    const p = () => `$${params.length}`;

    if (updates.sourceName !== undefined) { params.push(updates.sourceName); setClauses.push(`source_name = ${p()}`); }
    if (updates.sourceUrl !== undefined) { params.push(updates.sourceUrl); setClauses.push(`source_url = ${p()}`); }
    if (updates.aiSummary !== undefined) { params.push(updates.aiSummary); setClauses.push(`ai_summary = ${p()}`); }

    params.push(sourceId);
    const sourceIdParam = `$${params.length}`;
    params.push(id);
    const incidentIdParam = `$${params.length}`;

    const result = await pool.query(
      `UPDATE incident_sources SET ${setClauses.join(', ')} WHERE id = ${sourceIdParam} AND incident_id = ${incidentIdParam} RETURNING id, incident_id, source_name, source_url, ai_summary, created_at`,
      params,
    );
    if (result.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Source not found on this incident');

    res.json(mapSource(result.rows[0] as Record<string, unknown>));
  } catch (err) {
    next(err);
  }
});

// DELETE /incidents/:id/sources/:sourceId
router.delete('/:id/sources/:sourceId', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, sourceId } = req.params;
    const actor = await resolveUser(req.user!.sub);

    const result = await pool.query(
      'DELETE FROM incident_sources WHERE id = $1 AND incident_id = $2 RETURNING source_name',
      [sourceId, id],
    );
    if (result.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Source not found on this incident');

    const sourceName = (result.rows[0] as Record<string, unknown>).source_name as string;
    await writeAuditLog({ incidentId: id, action: 'incident_updated', actorId: actor.id, actorName: actor.display_name, targetType: 'source', targetId: sourceId, metadata: { operation: 'source_removed', sourceName } });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
