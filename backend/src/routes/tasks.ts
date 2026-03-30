import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { writeAuditLog } from '../services/auditService.js';

const router = Router();

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ['assigned'],
  assigned: ['in_progress'],
  in_progress: ['blocked', 'completed'],
  blocked: ['in_progress'],
  completed: [],
};

const createTaskSchema = z.object({
  title: z.string().min(1),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  groupId: z.string().uuid(),
  description: z.string().optional(),
  agentId: z.string().uuid().optional(),
  dueTime: z.string().datetime().optional(),
});

const updateTaskSchema = z.object({
  status: z.enum(['new', 'assigned', 'in_progress', 'blocked', 'completed']).optional(),
  agentId: z.string().uuid().optional(),
  groupId: z.string().uuid().optional(),
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  dueTime: z.string().datetime().nullable().optional(),
}).refine(
  (d) => d.status !== undefined || d.agentId !== undefined || d.groupId !== undefined || d.title !== undefined || d.description !== undefined || d.dueTime !== undefined,
  { message: 'At least one field must be provided' },
);

async function resolveUser(cognitoSub: string) {
  const result = await pool.query('SELECT id, display_name FROM users WHERE cognito_sub = $1', [cognitoSub]);
  if (result.rows.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'User record not found');
  return result.rows[0] as { id: string; display_name: string };
}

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

// GET /incidents/:id/tasks
router.get('/:id/tasks', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const incidentCheck = await pool.query('SELECT id FROM incidents WHERE id = $1', [id]);
    if (incidentCheck.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');

    const result = await pool.query(
      'SELECT id, incident_id, group_id, agent_id, title, description, priority, status, due_time, created_at, updated_at FROM tasks WHERE incident_id = $1 ORDER BY created_at ASC',
      [id],
    );
    res.json(result.rows.map(mapTask));
  } catch (err) {
    next(err);
  }
});

// POST /incidents/:id/tasks
router.post('/:id/tasks', validate(createTaskSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, priority, groupId, description, agentId, dueTime } = req.body as z.infer<typeof createTaskSchema>;
    const actor = await resolveUser(req.user!.sub);

    const incidentResult = await pool.query('SELECT id, status FROM incidents WHERE id = $1', [id]);
    if (incidentResult.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    if ((incidentResult.rows[0] as { status: string }).status === 'closed') {
      throw new AppError(422, 'INCIDENT_CLOSED', 'Cannot create tasks on a closed incident');
    }

    const initialStatus = agentId ? 'assigned' : 'new';
    const taskResult = await pool.query(
      'INSERT INTO tasks (incident_id, group_id, agent_id, title, description, priority, status, due_time) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, incident_id, group_id, agent_id, title, description, priority, status, due_time, created_at, updated_at',
      [id, groupId, agentId ?? null, title, description ?? null, priority, initialStatus, dueTime ?? null],
    );
    const task = taskResult.rows[0] as Record<string, unknown>;

    await writeAuditLog({ incidentId: id, action: 'task_created', actorId: actor.id, actorName: actor.display_name, targetType: 'task', targetId: task.id as string, metadata: { title, priority, groupId } });
    if (agentId) {
      await writeAuditLog({ incidentId: id, action: 'task_assigned', actorId: actor.id, actorName: actor.display_name, targetType: 'task', targetId: task.id as string, metadata: { agentId } });
    }

    res.status(201).json(mapTask(task));
  } catch (err) {
    next(err);
  }
});

// PATCH /incidents/:id/tasks/:taskId
router.patch('/:id/tasks/:taskId', validate(updateTaskSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, taskId } = req.params;
    const updates = req.body as z.infer<typeof updateTaskSchema>;
    const actor = await resolveUser(req.user!.sub);

    const taskResult = await pool.query(
      'SELECT id, incident_id, group_id, agent_id, title, description, priority, status, due_time, created_at, updated_at FROM tasks WHERE id = $1 AND incident_id = $2',
      [taskId, id],
    );
    if (taskResult.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    const current = taskResult.rows[0] as Record<string, unknown>;
    const currentStatus = current.status as string;

    // Reject reassignment of completed tasks
    if (currentStatus === 'completed' && (updates.agentId !== undefined || (updates as Record<string, unknown>).groupId !== undefined)) {
      throw new AppError(422, 'COMPLETED_TASK', 'Cannot reassign a completed task');
    }

    let targetStatus: string | undefined = updates.status;
    if (updates.agentId !== undefined && targetStatus === undefined) targetStatus = 'assigned';

    if (targetStatus !== undefined && targetStatus !== currentStatus) {
      const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? [];
      if (!allowed.includes(targetStatus)) {
        throw new AppError(422, 'INVALID_TRANSITION', `Cannot transition task from '${currentStatus}' to '${targetStatus}'`);
      }
    }

    const setClauses: string[] = [];
    const params: unknown[] = [];
    const p = () => `$${params.length}`;

    if (targetStatus !== undefined) { params.push(targetStatus); setClauses.push(`status = ${p()}`); }
    if (updates.agentId !== undefined) { params.push(updates.agentId); setClauses.push(`agent_id = ${p()}`); }
    if (updates.groupId !== undefined) {
      params.push(updates.groupId); setClauses.push(`group_id = ${p()}`);
      // When reassigning to a group, clear the agent
      if (updates.agentId === undefined) { setClauses.push('agent_id = NULL'); }
    }
    if (updates.title !== undefined) { params.push(updates.title); setClauses.push(`title = ${p()}`); }
    if (updates.description !== undefined) { params.push(updates.description); setClauses.push(`description = ${p()}`); }
    if (updates.dueTime !== undefined) { params.push(updates.dueTime); setClauses.push(`due_time = ${p()}`); }
    setClauses.push('updated_at = NOW()');
    params.push(taskId);
    const whereParam = `$${params.length}`;

    const updatedResult = await pool.query(
      `UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ${whereParam} RETURNING id, incident_id, group_id, agent_id, title, description, priority, status, due_time, created_at, updated_at`,
      params,
    );

    if (updates.agentId !== undefined) {
      await writeAuditLog({ incidentId: id, action: 'task_assigned', actorId: actor.id, actorName: actor.display_name, targetType: 'task', targetId: taskId, metadata: { agentId: updates.agentId } });
    }
    if (updates.groupId !== undefined) {
      await writeAuditLog({ incidentId: id, action: 'task_assigned', actorId: actor.id, actorName: actor.display_name, targetType: 'task', targetId: taskId, metadata: { groupId: updates.groupId } });
    }
    if (targetStatus !== undefined && targetStatus !== currentStatus) {
      await writeAuditLog({ incidentId: id, action: 'task_status_changed', actorId: actor.id, actorName: actor.display_name, targetType: 'task', targetId: taskId, metadata: { previousStatus: currentStatus, newStatus: targetStatus } });
    }

    res.json(mapTask(updatedResult.rows[0] as Record<string, unknown>));
  } catch (err) {
    next(err);
  }
});

export default router;
