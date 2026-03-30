import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { pool } from '../db/client.js';

const router = Router();

// GET /metrics/agents — Agent performance metrics
router.get('/agents', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query(`
      SELECT
        u.id AS agent_id,
        u.display_name,
        COUNT(t.id)::int AS total_assigned,
        COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS total_completed,
        COALESCE(
          AVG(EXTRACT(EPOCH FROM (t.updated_at - t.created_at)))
          FILTER (WHERE t.status = 'completed'),
          0
        )::float AS avg_completion_time,
        COUNT(t.id) FILTER (
          WHERE t.due_time IS NOT NULL
            AND t.due_time < NOW()
            AND t.status != 'completed'
        )::int AS overdue_count
      FROM users u
      LEFT JOIN tasks t ON t.agent_id = u.id
        AND t.incident_id IN (
          SELECT id FROM incidents WHERE status IN ('open', 'monitoring')
        )
      GROUP BY u.id, u.display_name
      ORDER BY u.display_name
    `);

    res.json(result.rows.map((r) => ({
      agentId: r.agent_id,
      displayName: r.display_name,
      totalAssigned: r.total_assigned,
      totalCompleted: r.total_completed,
      completionRate: r.total_assigned > 0 ? r.total_completed / r.total_assigned : 0,
      avgCompletionTime: r.avg_completion_time,
      overdueCount: r.overdue_count,
    })));
  } catch (err) {
    next(err);
  }
});

// GET /metrics/groups — Group performance metrics
router.get('/groups', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query(`
      SELECT
        ag.id AS group_id,
        ag.name AS group_name,
        COUNT(t.id)::int AS total_assigned,
        COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS total_completed,
        COALESCE(
          AVG(EXTRACT(EPOCH FROM (t.updated_at - t.created_at)))
          FILTER (WHERE t.status = 'completed'),
          0
        )::float AS avg_completion_time,
        COUNT(t.id) FILTER (
          WHERE t.due_time IS NOT NULL
            AND t.due_time < NOW()
            AND t.status != 'completed'
        )::int AS overdue_count
      FROM agent_groups ag
      LEFT JOIN tasks t ON t.group_id = ag.id
        AND t.incident_id IN (
          SELECT id FROM incidents WHERE status IN ('open', 'monitoring')
        )
      WHERE ag.is_reusable = TRUE
      GROUP BY ag.id, ag.name
      ORDER BY ag.name
    `);

    res.json(result.rows.map((r) => ({
      groupId: r.group_id,
      groupName: r.group_name,
      totalAssigned: r.total_assigned,
      totalCompleted: r.total_completed,
      completionRate: r.total_assigned > 0 ? r.total_completed / r.total_assigned : 0,
      avgCompletionTime: r.avg_completion_time,
      overdueCount: r.overdue_count,
    })));
  } catch (err) {
    next(err);
  }
});

// GET /metrics/agents/workload — Active task count per agent
router.get('/agents/workload', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query(`
      SELECT
        u.id AS agent_id,
        u.display_name,
        COUNT(t.id)::int AS active_tasks
      FROM users u
      LEFT JOIN tasks t ON t.agent_id = u.id
        AND t.status != 'completed'
        AND t.incident_id IN (
          SELECT id FROM incidents WHERE status IN ('open', 'monitoring')
        )
      GROUP BY u.id, u.display_name
      ORDER BY active_tasks ASC
    `);

    res.json(result.rows.map((r) => ({
      agentId: r.agent_id,
      displayName: r.display_name,
      activeTasks: r.active_tasks,
    })));
  } catch (err) {
    next(err);
  }
});

// GET /metrics/groups/workload — Active task count per group
router.get('/groups/workload', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query(`
      SELECT
        ag.id AS group_id,
        ag.name AS group_name,
        COUNT(t.id)::int AS active_tasks
      FROM agent_groups ag
      LEFT JOIN tasks t ON t.group_id = ag.id
        AND t.status != 'completed'
        AND t.incident_id IN (
          SELECT id FROM incidents WHERE status IN ('open', 'monitoring')
        )
      WHERE ag.is_reusable = TRUE
      GROUP BY ag.id, ag.name
      ORDER BY active_tasks ASC
    `);

    res.json(result.rows.map((r) => ({
      groupId: r.group_id,
      groupName: r.group_name,
      activeTasks: r.active_tasks,
    })));
  } catch (err) {
    next(err);
  }
});

export default router;
