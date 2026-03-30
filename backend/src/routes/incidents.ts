import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { writeAuditLog } from '../services/auditService.js';

const router = Router();

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const createIncidentSchema = z.object({
  title: z.string().min(1),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  region: z.string().min(1),
  clients: z.array(z.string().min(1)).min(1),
});

const updateIncidentSchema = z.object({
  status: z.enum(['open', 'monitoring', 'resolved', 'closed']).optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
}).refine((d: { status?: string; severity?: string }) => d.status !== undefined || d.severity !== undefined, {
  message: 'At least one of status or severity must be provided',
});

const addTravellerSchema = z.object({
  travellerName: z.string().min(1),
  travellerRef: z.string().optional(),
});

const addClientSchema = z.object({
  clientName: z.string().min(1),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Map a DB row to camelCase incident shape */
function mapIncident(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    severity: row.severity,
    region: row.region,
    incidentManagerId: row.incident_manager_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Resolve the internal user record from req.user.sub */
async function resolveUser(cognitoSub: string) {
  const result = await pool.query(
    'SELECT id, display_name FROM users WHERE cognito_sub = $1',
    [cognitoSub],
  );
  if (result.rows.length === 0) {
    throw new AppError(401, 'UNAUTHORIZED', 'User record not found');
  }
  return result.rows[0] as { id: string; display_name: string };
}

/** Fetch incident and assert it exists; optionally assert it is open/monitoring */
async function fetchIncident(id: string, requireEditable = false) {
  const result = await pool.query(
    'SELECT id, title, status, severity, region, incident_manager_id, created_at, updated_at FROM incidents WHERE id = $1',
    [id],
  );
  if (result.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  }
  const incident = result.rows[0] as Record<string, unknown>;
  if (requireEditable && incident.status !== 'open' && incident.status !== 'monitoring') {
    throw new AppError(422, 'INVALID_STATUS', 'Incident must be open or monitoring to modify travellers or clients');
  }
  return incident;
}

// ---------------------------------------------------------------------------
// GET /incidents
// ---------------------------------------------------------------------------

router.get('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, severity, region, search } = req.query as Record<string, string | undefined>;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status) {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }
    if (severity) {
      params.push(severity);
      conditions.push(`i.severity = $${params.length}`);
    }
    if (region) {
      params.push(region);
      conditions.push(`i.region = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(i.title ILIKE $${idx} OR EXISTS (
          SELECT 1 FROM incident_clients ic
          WHERE ic.incident_id = i.id AND ic.client_name ILIKE $${idx}
        ))`,
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT
        i.id, i.title, i.status, i.severity, i.region,
        i.incident_manager_id, i.created_at, i.updated_at
      FROM incidents i
      ${where}
      ORDER BY
        CASE i.severity
          WHEN 'critical' THEN 4
          WHEN 'high'     THEN 3
          WHEN 'medium'   THEN 2
          WHEN 'low'      THEN 1
          ELSE 0
        END DESC,
        i.created_at DESC
    `;

    const result = await pool.query(sql, params);
    res.json(result.rows.map(mapIncident));
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /incidents
// ---------------------------------------------------------------------------

router.post(
  '/',
  validate(createIncidentSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { title, severity, region, clients } = req.body as z.infer<typeof createIncidentSchema>;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const incidentResult = await client.query(
          `INSERT INTO incidents (title, severity, region, incident_manager_id)
           VALUES ($1, $2, $3, $4)
           RETURNING id, title, status, severity, region, incident_manager_id, created_at, updated_at`,
          [title, severity, region, actor.id],
        );
        const incident = incidentResult.rows[0];

        // Insert clients
        for (const clientName of clients) {
          await client.query(
            'INSERT INTO incident_clients (incident_id, client_name) VALUES ($1, $2)',
            [incident.id, clientName],
          );
        }

        await client.query('COMMIT');

        // Write audit log (outside transaction — best-effort, non-blocking)
        await writeAuditLog({
          incidentId: incident.id,
          action: 'incident_created',
          actorId: actor.id,
          actorName: actor.display_name,
          targetType: 'incident',
          targetId: incident.id,
          metadata: { title, severity, region, clients },
        });

        res.status(201).json(mapIncident(incident));
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /incidents/:id
// ---------------------------------------------------------------------------

router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const incidentResult = await pool.query(
      `SELECT id, title, status, severity, region, incident_manager_id, created_at, updated_at
       FROM incidents WHERE id = $1`,
      [id],
    );

    if (incidentResult.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    }

    const incident = incidentResult.rows[0];

    const clientsResult = await pool.query(
      'SELECT id, client_name FROM incident_clients WHERE incident_id = $1',
      [id],
    );

    const travellersResult = await pool.query(
      'SELECT id, traveller_name, traveller_ref FROM incident_travellers WHERE incident_id = $1',
      [id],
    );

    res.json({
      ...mapIncident(incident),
      clients: clientsResult.rows.map((r) => ({
        id: r.id,
        clientName: r.client_name,
      })),
      travellers: travellersResult.rows.map((r) => ({
        id: r.id,
        travellerName: r.traveller_name,
        travellerRef: r.traveller_ref ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// PATCH /incidents/:id
// ---------------------------------------------------------------------------

router.patch(
  '/:id',
  validate(updateIncidentSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const updates = req.body as z.infer<typeof updateIncidentSchema>;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);

      // Fetch current incident
      const currentResult = await pool.query(
        'SELECT id, title, status, severity, region, incident_manager_id, created_at, updated_at FROM incidents WHERE id = $1',
        [id],
      );

      if (currentResult.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Incident not found');
      }

      const current = currentResult.rows[0];

      // Build SET clause dynamically
      const setClauses: string[] = [];
      const params: unknown[] = [];

      if (updates.status !== undefined) {
        params.push(updates.status);
        setClauses.push(`status = $${params.length}`);
      }
      if (updates.severity !== undefined) {
        params.push(updates.severity);
        setClauses.push(`severity = $${params.length}`);
      }

      setClauses.push(`updated_at = NOW()`);
      params.push(id);

      const updatedResult = await pool.query(
        `UPDATE incidents SET ${setClauses.join(', ')} WHERE id = $${params.length}
         RETURNING id, title, status, severity, region, incident_manager_id, created_at, updated_at`,
        params,
      );

      const updated = updatedResult.rows[0];

      // Build metadata with previous and new values
      const metadata: Record<string, unknown> = {};
      if (updates.status !== undefined) {
        metadata.previousStatus = current.status;
        metadata.newStatus = updates.status;
      }
      if (updates.severity !== undefined) {
        metadata.previousSeverity = current.severity;
        metadata.newSeverity = updates.severity;
      }

      await writeAuditLog({
        incidentId: id,
        action: 'incident_updated',
        actorId: actor.id,
        actorName: actor.display_name,
        targetType: 'incident',
        targetId: id,
        metadata,
      });

      res.json(mapIncident(updated));
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /incidents/:id/travellers
// ---------------------------------------------------------------------------

router.post(
  '/:id/travellers',
  validate(addTravellerSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { travellerName, travellerRef } = req.body as z.infer<typeof addTravellerSchema>;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);
      await fetchIncident(id, true);

      const result = await pool.query(
        `INSERT INTO incident_travellers (incident_id, traveller_name, traveller_ref)
         VALUES ($1, $2, $3)
         RETURNING id, traveller_name, traveller_ref`,
        [id, travellerName, travellerRef ?? null],
      );

      const traveller = result.rows[0];

      await writeAuditLog({
        incidentId: id,
        action: 'incident_updated',
        actorId: actor.id,
        actorName: actor.display_name,
        targetType: 'incident',
        targetId: id,
        metadata: { action: 'traveller_added', travellerName, travellerRef: travellerRef ?? null },
      });

      res.status(201).json({
        id: traveller.id,
        travellerName: traveller.traveller_name,
        travellerRef: traveller.traveller_ref ?? null,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /incidents/:id/travellers/:travellerId
// ---------------------------------------------------------------------------

router.delete(
  '/:id/travellers/:travellerId',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, travellerId } = req.params;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);
      await fetchIncident(id, true);

      const result = await pool.query(
        'DELETE FROM incident_travellers WHERE id = $1 AND incident_id = $2 RETURNING id',
        [travellerId, id],
      );

      if (result.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Traveller not found on this incident');
      }

      await writeAuditLog({
        incidentId: id,
        action: 'incident_updated',
        actorId: actor.id,
        actorName: actor.display_name,
        targetType: 'incident',
        targetId: id,
        metadata: { action: 'traveller_removed', travellerId },
      });

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// POST /incidents/:id/clients
// ---------------------------------------------------------------------------

router.post(
  '/:id/clients',
  validate(addClientSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { clientName } = req.body as z.infer<typeof addClientSchema>;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);
      await fetchIncident(id, true);

      const result = await pool.query(
        `INSERT INTO incident_clients (incident_id, client_name)
         VALUES ($1, $2)
         RETURNING id, client_name`,
        [id, clientName],
      );

      const incidentClient = result.rows[0];

      await writeAuditLog({
        incidentId: id,
        action: 'incident_updated',
        actorId: actor.id,
        actorName: actor.display_name,
        targetType: 'incident',
        targetId: id,
        metadata: { action: 'client_added', clientName },
      });

      res.status(201).json({
        id: incidentClient.id,
        clientName: incidentClient.client_name,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /incidents/:id/clients/:clientId
// ---------------------------------------------------------------------------

router.delete(
  '/:id/clients/:clientId',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, clientId } = req.params;
      const cognitoSub = req.user!.sub;

      const actor = await resolveUser(cognitoSub);
      await fetchIncident(id, true);

      const result = await pool.query(
        'DELETE FROM incident_clients WHERE id = $1 AND incident_id = $2 RETURNING id',
        [clientId, id],
      );

      if (result.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Client not found on this incident');
      }

      await writeAuditLog({
        incidentId: id,
        action: 'incident_updated',
        actorId: actor.id,
        actorName: actor.display_name,
        targetType: 'incident',
        targetId: id,
        metadata: { action: 'client_removed', clientId },
      });

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;
