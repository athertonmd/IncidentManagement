import express from 'express';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import incidentsRouter from './routes/incidents.js';
import tasksRouter from './routes/tasks.js';
import sourcesRouter from './routes/sources.js';
import communicationsRouter from './routes/communications.js';
import auditRouter from './routes/audit.js';
import eventsRouter from './routes/events.js';
import groupsRouter from './routes/groups.js';
import metricsRouter from './routes/metrics.js';
import messagesRouter from './routes/messages.js';
import agentTasksRouter from './routes/agentTasks.js';

const app = express();

app.use(express.json());

// Public routes — no JWT required
app.use('/auth', authRouter);

// All routes below this line require a valid JWT
app.use(requireAuth);

// Health check (protected — confirms token is valid)
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Incidents CRUD
app.use('/incidents', incidentsRouter);

// Task sub-routes under /incidents/:id/tasks
app.use('/incidents', tasksRouter);

// Source sub-routes under /incidents/:id/sources
app.use('/incidents', sourcesRouter);

// Communications sub-routes under /incidents/:id/communications
app.use('/incidents', communicationsRouter);

// Internal messages sub-routes under /incidents/:id/messages
app.use('/incidents', messagesRouter);

// Audit log sub-routes under /incidents/:id/audit
app.use('/incidents', auditRouter);

// Group library
app.use('/groups', groupsRouter);

// Metrics endpoints
app.use('/metrics', metricsRouter);

// Agent tasks endpoint
app.use('/agents', agentTasksRouter);

// SSE real-time event stream
app.use('/events', eventsRouter);

// Global error handler — must be registered after all routes
app.use(errorHandler);

export default app;
