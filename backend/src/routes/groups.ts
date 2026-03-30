import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pool } from '../db/client.js';
import { AppError } from '../errors.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

const createGroupSchema = z.object({
  name: z.string().min(1),
});

const addAgentSchema = z.object({
  userId: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Resolve the internal user record from cognito_sub */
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

/** Fetch a reusable group and assert it exists */
async function fetchGroup(id: string) {
  const result = await pool.query(
    'SELECT id, name, is_reusable, created_at, updated_at FROM agent_groups WHERE id = $1 AND is_reusable = TRUE',
    [id],
  );
  if (result.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Group not found');
  }
  return result.rows[0] as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// GET /groups — list all reusable groups with member count
// ---------------------------------------------------------------------------

router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT
         ag.id,
         ag.name,
         ag.created_at,
         ag.updated_at,
         COUNT(gm.id)::int AS member_count
       FROM agent_groups ag
       LEFT JOIN group_members gm ON gm.group_id = ag.id
       WHERE ag.is_reusable = TRUE
       GROUP BY ag.id
       ORDER BY ag.name ASC`,
    );

    res.json(
      result.rows.map((r) => ({
        id: r.id,
        name: r.name,
        memberCount: r.member_count,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    );
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /groups — create a reusable group (unique name enforced)
// ---------------------------------------------------------------------------

router.post(
  '/',
  validate(createGroupSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name } = req.body as z.infer<typeof createGroupSchema>;

      // Enforce unique name among reusable groups
      const existing = await pool.query(
        'SELECT id FROM agent_groups WHERE name = $1 AND is_reusable = TRUE',
        [name],
      );
      if (existing.rows.length > 0) {
        throw new AppError(409, 'CONFLICT', 'A reusable group with that name already exists');
      }

      const result = await pool.query(
        `INSERT INTO agent_groups (name, is_reusable)
         VALUES ($1, TRUE)
         RETURNING id, name, is_reusable, created_at, updated_at`,
        [name],
      );

      const group = result.rows[0];
      res.status(201).json({
        id: group.id,
        name: group.name,
        isReusable: group.is_reusable,
        memberCount: 0,
        createdAt: group.created_at,
        updatedAt: group.updated_at,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// GET /groups/:id/agents — list all agents in a group
// ---------------------------------------------------------------------------

router.get('/:id/agents', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    await fetchGroup(id);

    const result = await pool.query(
      `SELECT u.id, u.display_name, u.email, gm.joined_at
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = $1
       ORDER BY gm.joined_at ASC`,
      [id],
    );

    res.json(
      result.rows.map((r) => ({
        id: r.id,
        displayName: r.display_name,
        email: r.email,
        joinedAt: r.joined_at,
      })),
    );
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /groups/:id/agents — add a user to a group
// ---------------------------------------------------------------------------

router.post(
  '/:id/agents',
  validate(addAgentSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { userId } = req.body as z.infer<typeof addAgentSchema>;

      await fetchGroup(id);

      // Verify the user exists
      const userResult = await pool.query(
        'SELECT id, display_name, email FROM users WHERE id = $1',
        [userId],
      );
      if (userResult.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'User not found');
      }
      const user = userResult.rows[0];

      // Check for duplicate membership
      const memberCheck = await pool.query(
        'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
        [id, userId],
      );
      if (memberCheck.rows.length > 0) {
        throw new AppError(409, 'CONFLICT', 'User is already a member of this group');
      }

      const result = await pool.query(
        `INSERT INTO group_members (group_id, user_id)
         VALUES ($1, $2)
         RETURNING id, joined_at`,
        [id, userId],
      );

      const member = result.rows[0];
      res.status(201).json({
        id: member.id,
        groupId: id,
        userId: user.id,
        displayName: user.display_name,
        email: user.email,
        joinedAt: member.joined_at,
      });
    } catch (err) {
      next(err);
    }
  },
);

// ---------------------------------------------------------------------------
// DELETE /groups/:id/agents/:agentId — remove a user from a group
// ---------------------------------------------------------------------------

router.delete(
  '/:id/agents/:agentId',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, agentId } = req.params;

      // Resolve caller (validates auth context is usable)
      await resolveUser(req.user!.sub);

      await fetchGroup(id);

      const result = await pool.query(
        'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2 RETURNING id',
        [id, agentId],
      );

      if (result.rows.length === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Agent not found in this group');
      }

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
);

export default router;
