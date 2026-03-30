import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { pool } from '../db/client.js';

const router = Router();

const SEVERITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

function mapTask(row: Record<string, unknown>) {
  const dueTime = row.due_time as string | null;
  const status = row.status as string;
  return {
    id: row.id,
    incidentId: row.incident_id,
    groupId: row.group_id,
    agentId: row.agent_id ?? null,
    title: row.title,
    description: row.description ?? null,
    priority: row.priority,
    status,
    dueTime: dueTime ?? null,
    isOverdue: dueTime != null && new Date(dueTime) < new Date() && status !== 'completed',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /agents/:agentId/tasks
router.get('/:agentId/tasks', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { agentId } = req.params;

    // Get tasks for this agent on active incidents
    const tasksResult = await pool.query(
      `SELECT t.id, t.incident_id, t.group_id, t.agent_id, t.title, t.description,
              t.priority, t.status, t.due_time, t.created_at, t.updated_at,
              i.title AS incident_title, i.severity AS incident_severity,
              i.status AS incident_status, i.region AS incident_region,
              i.created_at AS incident_created_at
       FROM tasks t
       JOIN incidents i ON t.incident_id = i.id
       WHERE t.agent_id = $1 AND i.status IN ('open', 'monitoring')
       ORDER BY i.created_at DESC`,
      [agentId],
    );

    // Group tasks by incident
    const incidentMap = new Map<string, {
      incident: { id: string; title: string; severity: string; status: string; region: string; createdAt: string };
      tasks: ReturnType<typeof mapTask>[];
    }>();

    for (const row of tasksResult.rows) {
      const r = row as Record<string, unknown>;
      const incId = r.incident_id as string;
      if (!incidentMap.has(incId)) {
        incidentMap.set(incId, {
          incident: {
            id: incId,
            title: r.incident_title as string,
            severity: r.incident_severity as string,
            status: r.incident_status as string,
            region: r.incident_region as string,
            createdAt: (r.incident_created_at as Date).toISOString(),
          },
          tasks: [],
        });
      }
      incidentMap.get(incId)!.tasks.push(mapTask(r));
    }

    // Fetch travellers, clients, sources, communications for each incident
    const incidentIds = [...incidentMap.keys()];
    const result = [];

    for (const incId of incidentIds) {
      const entry = incidentMap.get(incId)!;

      const [travellers, clients, sources, comms] = await Promise.all([
        pool.query('SELECT id, traveller_name, traveller_ref FROM incident_travellers WHERE incident_id = $1', [incId]),
        pool.query('SELECT id, client_name FROM incident_clients WHERE incident_id = $1', [incId]),
        pool.query('SELECT id, incident_id, source_name, source_url, ai_summary, created_at FROM incident_sources WHERE incident_id = $1 ORDER BY created_at DESC', [incId]),
        pool.query('SELECT id, incident_id, task_id, recipient_type, recipient_id, channel, status, created_at, updated_at FROM communications WHERE incident_id = $1', [incId]),
      ]);

      // Sort tasks: priority desc, dueTime asc (nulls last)
      entry.tasks.sort((a, b) => {
        const pa = SEVERITY_ORDER[a.priority as string] ?? 0;
        const pb = SEVERITY_ORDER[b.priority as string] ?? 0;
        if (pb !== pa) return pb - pa;
        if (a.dueTime == null && b.dueTime == null) return 0;
        if (a.dueTime == null) return 1;
        if (b.dueTime == null) return -1;
        return new Date(a.dueTime as string).getTime() - new Date(b.dueTime as string).getTime();
      });

      result.push({
        incident: entry.incident,
        travellers: travellers.rows.map((r) => {
          const row = r as Record<string, unknown>;
          return { id: row.id, travellerName: row.traveller_name, travellerRef: row.traveller_ref ?? null };
        }),
        clients: clients.rows.map((r) => {
          const row = r as Record<string, unknown>;
          return { id: row.id, clientName: row.client_name };
        }),
        sources: sources.rows.map((r) => {
          const row = r as Record<string, unknown>;
          return { id: row.id, incidentId: row.incident_id, sourceName: row.source_name, sourceUrl: row.source_url, aiSummary: row.ai_summary, createdAt: row.created_at };
        }),
        tasks: entry.tasks,
        communications: comms.rows.map((r) => {
          const row = r as Record<string, unknown>;
          return { id: row.id, incidentId: row.incident_id, taskId: row.task_id ?? null, recipientType: row.recipient_type, recipientId: row.recipient_id, channel: row.channel, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at };
        }),
      });
    }

    // Sort incidents: severity desc, createdAt desc
    result.sort((a, b) => {
      const sa = SEVERITY_ORDER[a.incident.severity] ?? 0;
      const sb = SEVERITY_ORDER[b.incident.severity] ?? 0;
      if (sb !== sa) return sb - sa;
      return new Date(b.incident.createdAt).getTime() - new Date(a.incident.createdAt).getTime();
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
