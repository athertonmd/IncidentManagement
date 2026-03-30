import { Router } from 'express';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { pool } from '../db/client.js';

const router = Router();

const region = process.env.COGNITO_REGION ?? 'us-east-1';
const userPoolId = process.env.COGNITO_USER_POOL_ID ?? '';

const jwks = jwksClient({
  jwksUri: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}/.well-known/jwks.json`,
  cache: true,
  rateLimit: true,
});

function verifyToken(token: string): Promise<jwt.JwtPayload> {
  return new Promise((resolve, reject) => {
    jwt.verify(token, (header, callback) => {
      jwks.getSigningKey(header.kid, (err, key) => {
        if (err || !key) return callback(err ?? new Error('Signing key not found'));
        callback(null, key.getPublicKey());
      });
    }, { algorithms: ['RS256'] }, (err, decoded) => {
      if (err || !decoded || typeof decoded === 'string') return reject(err ?? new Error('Invalid token'));
      resolve(decoded as jwt.JwtPayload);
    });
  });
}

// Track last-seen timestamps per incident for change detection
interface IncidentSnapshot {
  updatedAt: string;
  taskCount: number;
  commCount: number;
  auditCount: number;
}

async function getIncidentSnapshot(incidentId: string): Promise<IncidentSnapshot | null> {
  const result = await pool.query(
    `SELECT
       i.updated_at,
       (SELECT COUNT(*) FROM tasks t WHERE t.incident_id = i.id)::int AS task_count,
       (SELECT COUNT(*) FROM communications c WHERE c.incident_id = i.id)::int AS comm_count,
       (SELECT COUNT(*) FROM audit_logs a WHERE a.incident_id = i.id)::int AS audit_count
     FROM incidents i WHERE i.id = $1`,
    [incidentId],
  );
  if (result.rows.length === 0) return null;
  const r = result.rows[0];
  return {
    updatedAt: String(r.updated_at),
    taskCount: r.task_count as number,
    commCount: r.comm_count as number,
    auditCount: r.audit_count as number,
  };
}

// GET /events — SSE stream for real-time incident updates
// Accepts JWT via Authorization header or ?token= query param
router.get('/', async (req: Request, res: Response): Promise<void> => {
  // Authenticate — token can come from Authorization header or query param
  const authHeader = req.headers.authorization;
  const queryToken = req.query.token as string | undefined;
  const rawToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : queryToken;

  if (!rawToken) {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Missing token' });
    return;
  }

  try {
    await verifyToken(rawToken);
  } catch {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Invalid or expired token' });
    return;
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send initial heartbeat
  res.write('event: connected\ndata: {}\n\n');

  // Track snapshots per incident to detect changes
  const snapshots = new Map<string, IncidentSnapshot>();

  const POLL_INTERVAL_MS = 25_000; // poll every 25s — well within the 30s SLA

  const poll = async () => {
    try {
      // Get all active incidents
      const incidentsResult = await pool.query(
        `SELECT id FROM incidents WHERE status IN ('open', 'monitoring')`,
      );

      for (const row of incidentsResult.rows) {
        const incidentId = row.id as string;
        const snapshot = await getIncidentSnapshot(incidentId);
        if (!snapshot) continue;

        const prev = snapshots.get(incidentId);
        const changed = !prev ||
          prev.updatedAt !== snapshot.updatedAt ||
          prev.taskCount !== snapshot.taskCount ||
          prev.commCount !== snapshot.commCount ||
          prev.auditCount !== snapshot.auditCount;

        if (changed) {
          snapshots.set(incidentId, snapshot);
          const payload = JSON.stringify({ incidentId, ...snapshot });
          res.write(`event: incident_updated\ndata: ${payload}\n\n`);
        }
      }
    } catch {
      // Swallow poll errors — client will reconnect via EventSource retry
    }
  };

  // Run first poll immediately, then on interval
  await poll();
  const timer = setInterval(() => { void poll(); }, POLL_INTERVAL_MS);

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(timer);
    res.end();
  });
});

export default router;
