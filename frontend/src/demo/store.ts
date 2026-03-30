/**
 * Mutable in-memory store for demo mode.
 * All mutations return updated copies — pages re-render via React state.
 */
import type { Communication, AuditLog, IncidentStatus, Severity, TaskStatus, IncidentSource, AgentPerformance, GroupPerformance, AgentWorkload, GroupWorkload, InternalMessage } from '@incident-manager/shared';
import type { IncidentDetail } from '../api/incidents.js';
import type { TaskWithOverdue } from '../api/tasks.js';
import type { GroupWithCount, IncidentGroup } from '../api/groups.js';
import {
  DEMO_INCIDENTS, DEMO_GROUPS, DEMO_GROUP_MEMBERS, DEMO_INCIDENT_GROUPS,
  DEMO_TASKS, DEMO_COMMUNICATIONS, DEMO_AUDIT, DEMO_USERS, DEMO_SOURCES,
  DEMO_INTERNAL_MESSAGES,
} from './data.js';

// Deep-clone seed data so mutations don't affect the originals
let incidents: IncidentDetail[] = JSON.parse(JSON.stringify(DEMO_INCIDENTS)) as IncidentDetail[];
let groups: GroupWithCount[] = JSON.parse(JSON.stringify(DEMO_GROUPS)) as GroupWithCount[];
const groupMembers: typeof DEMO_GROUP_MEMBERS = JSON.parse(JSON.stringify(DEMO_GROUP_MEMBERS));
const incidentGroups: typeof DEMO_INCIDENT_GROUPS = JSON.parse(JSON.stringify(DEMO_INCIDENT_GROUPS));
const tasks: typeof DEMO_TASKS = JSON.parse(JSON.stringify(DEMO_TASKS));
const communications: typeof DEMO_COMMUNICATIONS = JSON.parse(JSON.stringify(DEMO_COMMUNICATIONS));
const audit: typeof DEMO_AUDIT = JSON.parse(JSON.stringify(DEMO_AUDIT));
const sources: Record<string, IncidentSource[]> = JSON.parse(JSON.stringify(DEMO_SOURCES));
const internalMessages: Record<string, InternalMessage[]> = JSON.parse(JSON.stringify(DEMO_INTERNAL_MESSAGES));

let idCounter = 1000;
const nextId = () => `demo-${++idCounter}`;

function addAudit(incidentId: string, entry: Omit<AuditLog, 'id' | 'createdAt'>) {
  if (!audit[incidentId]) audit[incidentId] = [];
  audit[incidentId].unshift({ ...entry, id: nextId(), createdAt: new Date().toISOString() });
}

function computeOverdue(t: TaskWithOverdue): TaskWithOverdue {
  return { ...t, isOverdue: !!t.dueTime && new Date(t.dueTime) < new Date() && t.status !== 'completed' };
}

// ---------------------------------------------------------------------------
// Incidents
// ---------------------------------------------------------------------------

export const store = {
  incidents: {
    list(filters?: { status?: string; severity?: string; region?: string; search?: string }): IncidentDetail[] {
      let result = [...incidents];
      if (filters?.status) result = result.filter((i) => i.status === filters.status);
      if (filters?.severity) result = result.filter((i) => i.severity === filters.severity);
      if (filters?.region) result = result.filter((i) => i.region.toLowerCase().includes(filters.region!.toLowerCase()));
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        result = result.filter((i) =>
          i.title.toLowerCase().includes(q) ||
          i.clients.some((c) => c.clientName.toLowerCase().includes(q)),
        );
      }
      const order: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
      return result.sort((a, b) => (order[b.severity] ?? 0) - (order[a.severity] ?? 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    get(id: string): IncidentDetail {
      const inc = incidents.find((i) => i.id === id);
      if (!inc) throw new Error('Incident not found');
      return inc;
    },

    create(body: { title: string; severity: Severity; region: string; clients: string[] }): IncidentDetail {
      const inc: IncidentDetail = {
        id: nextId(), title: body.title, status: 'open', severity: body.severity,
        region: body.region, incidentManagerId: 'u1',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        clients: body.clients.map((name) => ({ id: nextId(), clientName: name })),
        travellers: [],
      };
      incidents.push(inc);
      addAudit(inc.id, { incidentId: inc.id, action: 'incident_created', actorId: 'u1', actorName: 'Demo User', targetType: 'incident', targetId: inc.id, metadata: { severity: inc.severity, status: inc.status } });
      return inc;
    },

    update(id: string, body: { status?: IncidentStatus; severity?: Severity }): IncidentDetail {
      const inc = incidents.find((i) => i.id === id);
      if (!inc) throw new Error('Incident not found');
      const meta: Record<string, unknown> = {};
      if (body.status) { meta.previousStatus = inc.status; meta.newStatus = body.status; inc.status = body.status; }
      if (body.severity) { meta.previousSeverity = inc.severity; meta.newSeverity = body.severity; inc.severity = body.severity; }
      inc.updatedAt = new Date().toISOString();
      addAudit(id, { incidentId: id, action: 'incident_updated', actorId: 'u1', actorName: 'Demo User', targetType: 'incident', targetId: id, metadata: meta });
      return inc;
    },
  },

  // ---------------------------------------------------------------------------
  // Groups
  // ---------------------------------------------------------------------------

  groups: {
    list(): GroupWithCount[] { return [...groups]; },

    create(body: { name: string }): GroupWithCount {
      if (groups.some((g) => g.name === body.name)) throw new Error('A reusable group with that name already exists');
      const g: GroupWithCount = { id: nextId(), name: body.name, isReusable: true, memberCount: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      groups.push(g);
      return g;
    },

    listAgents(groupId: string) {
      return groupMembers[groupId] ?? [];
    },

    removeAgent(groupId: string, agentId: string) {
      if (!groupMembers[groupId]) return;
      groupMembers[groupId] = groupMembers[groupId].filter((a) => a.id !== agentId);
      const g = groups.find((x) => x.id === groupId);
      if (g) g.memberCount = Math.max(0, g.memberCount - 1);
    },

    listForIncident(incidentId: string): IncidentGroup[] {
      return incidentGroups[incidentId] ?? [];
    },
  },

  // ---------------------------------------------------------------------------
  // Tasks
  // ---------------------------------------------------------------------------

  tasks: {
    list(incidentId: string): TaskWithOverdue[] {
      return (tasks[incidentId] ?? []).map(computeOverdue);
    },

    create(incidentId: string, body: { title: string; priority: Severity; groupId: string; description?: string; agentId?: string; dueTime?: string }): TaskWithOverdue {
      const inc = incidents.find((i) => i.id === incidentId);
      if (inc?.status === 'closed') throw new Error('Cannot create tasks on a closed incident');
      const t: TaskWithOverdue = {
        id: nextId(), incidentId, groupId: body.groupId, agentId: body.agentId,
        title: body.title, description: body.description, priority: body.priority,
        status: body.agentId ? 'assigned' : 'new', dueTime: body.dueTime,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isOverdue: false,
      };
      if (!tasks[incidentId]) tasks[incidentId] = [];
      tasks[incidentId].push(t);
      addAudit(incidentId, { incidentId, action: 'task_created', actorId: 'u1', actorName: 'Demo User', targetType: 'task', targetId: t.id, metadata: { title: t.title, priority: t.priority } });
      return computeOverdue(t);
    },

    update(incidentId: string, taskId: string, body: { status?: TaskStatus; agentId?: string; groupId?: string }): TaskWithOverdue {
      const list = tasks[incidentId] ?? [];
      const t = list.find((x) => x.id === taskId);
      if (!t) throw new Error('Task not found');

      // Reject reassignment of completed tasks
      if (t.status === 'completed' && (body.agentId !== undefined || body.groupId !== undefined)) {
        throw new Error('Cannot reassign a completed task');
      }

      const ALLOWED: Record<string, string[]> = { new: ['assigned'], assigned: ['in_progress'], in_progress: ['blocked', 'completed'], blocked: ['in_progress'], completed: [] };
      let targetStatus = body.status;
      if (body.agentId && !targetStatus) targetStatus = 'assigned';

      if (targetStatus && targetStatus !== t.status) {
        if (!(ALLOWED[t.status] ?? []).includes(targetStatus)) throw new Error(`Cannot transition from '${t.status}' to '${targetStatus}'`);
        const prev = t.status;
        t.status = targetStatus;
        addAudit(incidentId, { incidentId, action: 'task_status_changed', actorId: 'u1', actorName: 'Demo User', targetType: 'task', targetId: taskId, metadata: { previousStatus: prev, newStatus: targetStatus } });
      }
      if (body.agentId) {
        t.agentId = body.agentId;
        addAudit(incidentId, { incidentId, action: 'task_assigned', actorId: 'u1', actorName: 'Demo User', targetType: 'task', targetId: taskId, metadata: { agentId: body.agentId } });
      }
      if (body.groupId) {
        t.groupId = body.groupId;
        if (!body.agentId) t.agentId = undefined;
        addAudit(incidentId, { incidentId, action: 'task_assigned', actorId: 'u1', actorName: 'Demo User', targetType: 'task', targetId: taskId, metadata: { groupId: body.groupId } });
      }
      t.updatedAt = new Date().toISOString();
      return computeOverdue(t);
    },
  },

  // ---------------------------------------------------------------------------
  // Communications
  // ---------------------------------------------------------------------------

  communications: {
    list(incidentId: string): Communication[] {
      return [...(communications[incidentId] ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    update(incidentId: string, commId: string, body: { status: string }): Communication {
      const list = communications[incidentId] ?? [];
      const c = list.find((x) => x.id === commId);
      if (!c) throw new Error('Communication not found');
      const ALLOWED: Record<string, string[]> = { not_started: ['sent'], sent: ['acknowledged', 'failed'], acknowledged: [], failed: ['not_started'] };
      if (!(ALLOWED[c.status] ?? []).includes(body.status)) throw new Error(`Cannot transition from '${c.status}' to '${body.status}'`);
      const prev = c.status;
      c.status = body.status as Communication['status'];
      c.updatedAt = new Date().toISOString();
      addAudit(incidentId, { incidentId, action: 'communication_status_changed', actorId: 'u1', actorName: 'Demo User', targetType: 'communication', targetId: commId, metadata: { previousStatus: prev, newStatus: body.status } });
      return c;
    },
  },

  // ---------------------------------------------------------------------------
  // Audit
  // ---------------------------------------------------------------------------

  audit: {
    list(incidentId: string): AuditLog[] {
      return [...(audit[incidentId] ?? [])];
    },
  },

  // ---------------------------------------------------------------------------
  // Users (for display)
  // ---------------------------------------------------------------------------

  users: {
    list() { return DEMO_USERS; },
  },

  // ---------------------------------------------------------------------------
  // Sources
  // ---------------------------------------------------------------------------

  sources: {
    list(incidentId: string): IncidentSource[] {
      return [...(sources[incidentId] ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    create(incidentId: string, body: { sourceName: string; sourceUrl: string; aiSummary: string }): IncidentSource {
      const s: IncidentSource = {
        id: nextId(), incidentId, sourceName: body.sourceName, sourceUrl: body.sourceUrl,
        aiSummary: body.aiSummary, createdAt: new Date().toISOString(),
      };
      if (!sources[incidentId]) sources[incidentId] = [];
      sources[incidentId].unshift(s);
      addAudit(incidentId, { incidentId, action: 'incident_updated', actorId: 'u1', actorName: 'Demo User', targetType: 'source', targetId: s.id, metadata: { operation: 'source_added', sourceName: body.sourceName } });
      return s;
    },

    update(incidentId: string, sourceId: string, body: { sourceName?: string; sourceUrl?: string; aiSummary?: string }): IncidentSource {
      const list = sources[incidentId] ?? [];
      const s = list.find((x) => x.id === sourceId);
      if (!s) throw new Error('Source not found');
      if (body.sourceName !== undefined) s.sourceName = body.sourceName;
      if (body.sourceUrl !== undefined) s.sourceUrl = body.sourceUrl;
      if (body.aiSummary !== undefined) s.aiSummary = body.aiSummary;
      return s;
    },

    remove(incidentId: string, sourceId: string): void {
      const list = sources[incidentId] ?? [];
      const s = list.find((x) => x.id === sourceId);
      if (!s) throw new Error('Source not found');
      sources[incidentId] = list.filter((x) => x.id !== sourceId);
      addAudit(incidentId, { incidentId, action: 'incident_updated', actorId: 'u1', actorName: 'Demo User', targetType: 'source', targetId: sourceId, metadata: { operation: 'source_removed', sourceName: s.sourceName } });
    },
  },

  // ---------------------------------------------------------------------------
  // Metrics (computed from in-memory data)
  // ---------------------------------------------------------------------------

  metrics: {
    agentPerformance(): AgentPerformance[] {
      const activeIncidentIds = incidents.filter((i) => i.status === 'open' || i.status === 'monitoring').map((i) => i.id);
      const allActiveTasks = activeIncidentIds.flatMap((iid) => (tasks[iid] ?? []));

      return DEMO_USERS.map((user) => {
        const userTasks = allActiveTasks.filter((t) => t.agentId === user.id);
        const totalAssigned = userTasks.length;
        const completed = userTasks.filter((t) => t.status === 'completed');
        const totalCompleted = completed.length;
        const completionRate = totalAssigned > 0 ? totalCompleted / totalAssigned : 0;
        const avgCompletionTime = totalCompleted > 0
          ? completed.reduce((sum, t) => sum + (new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime()) / 1000, 0) / totalCompleted
          : 0;
        const overdueCount = userTasks.filter((t) => t.dueTime && new Date(t.dueTime) < new Date() && t.status !== 'completed').length;
        return { agentId: user.id, displayName: user.displayName, totalAssigned, totalCompleted, completionRate, avgCompletionTime, overdueCount };
      });
    },

    groupPerformance(): GroupPerformance[] {
      const activeIncidentIds = incidents.filter((i) => i.status === 'open' || i.status === 'monitoring').map((i) => i.id);
      const allActiveTasks = activeIncidentIds.flatMap((iid) => (tasks[iid] ?? []));

      return DEMO_GROUPS.map((group) => {
        const groupTasks = allActiveTasks.filter((t) => t.groupId === group.id);
        const totalAssigned = groupTasks.length;
        const completed = groupTasks.filter((t) => t.status === 'completed');
        const totalCompleted = completed.length;
        const completionRate = totalAssigned > 0 ? totalCompleted / totalAssigned : 0;
        const avgCompletionTime = totalCompleted > 0
          ? completed.reduce((sum, t) => sum + (new Date(t.updatedAt).getTime() - new Date(t.createdAt).getTime()) / 1000, 0) / totalCompleted
          : 0;
        const overdueCount = groupTasks.filter((t) => t.dueTime && new Date(t.dueTime) < new Date() && t.status !== 'completed').length;
        return { groupId: group.id, groupName: group.name, totalAssigned, totalCompleted, completionRate, avgCompletionTime, overdueCount };
      });
    },

    agentWorkload(): AgentWorkload[] {
      const activeIncidentIds = incidents.filter((i) => i.status === 'open' || i.status === 'monitoring').map((i) => i.id);
      const allActiveTasks = activeIncidentIds.flatMap((iid) => (tasks[iid] ?? []));

      return DEMO_USERS.map((user) => {
        const activeTasks = allActiveTasks.filter((t) => t.agentId === user.id && t.status !== 'completed').length;
        return { agentId: user.id, displayName: user.displayName, activeTasks };
      }).sort((a, b) => a.activeTasks - b.activeTasks);
    },

    groupWorkload(): GroupWorkload[] {
      const activeIncidentIds = incidents.filter((i) => i.status === 'open' || i.status === 'monitoring').map((i) => i.id);
      const allActiveTasks = activeIncidentIds.flatMap((iid) => (tasks[iid] ?? []));

      return DEMO_GROUPS.map((group) => {
        const activeTasks = allActiveTasks.filter((t) => t.groupId === group.id && t.status !== 'completed').length;
        return { groupId: group.id, groupName: group.name, activeTasks };
      }).sort((a, b) => a.activeTasks - b.activeTasks);
    },
  },

  // ---------------------------------------------------------------------------
  // Messages
  // ---------------------------------------------------------------------------

  messages: {
    list(incidentId: string, filters?: { recipientType?: string; recipientId?: string }): InternalMessage[] {
      let result = [...(internalMessages[incidentId] ?? [])];
      if (filters?.recipientType) result = result.filter((m) => m.recipientType === filters.recipientType);
      if (filters?.recipientId) result = result.filter((m) => m.recipientId === filters.recipientId);
      return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    create(incidentId: string, body: { recipientType: string; recipientId: string; body: string }): InternalMessage {
      const msg: InternalMessage = {
        id: nextId(),
        incidentId,
        senderId: 'u1',
        senderName: 'Demo User',
        recipientType: body.recipientType as InternalMessage['recipientType'],
        recipientId: body.recipientId,
        body: body.body,
        createdAt: new Date().toISOString(),
      };
      if (!internalMessages[incidentId]) internalMessages[incidentId] = [];
      internalMessages[incidentId].unshift(msg);
      return msg;
    },
  },

  // ---------------------------------------------------------------------------
  // Agent Tasks (cross-incident view)
  // ---------------------------------------------------------------------------

  agentTasks: {
    list(agentId: string) {
      const SEVERITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
      const activeIncidents = incidents.filter((i) => i.status === 'open' || i.status === 'monitoring');

      const result = activeIncidents
        .map((inc) => {
          const agentTasks = (tasks[inc.id] ?? [])
            .filter((t) => t.agentId === agentId)
            .map(computeOverdue)
            .sort((a, b) => {
              const pa = SEVERITY_ORDER[a.priority] ?? 0;
              const pb = SEVERITY_ORDER[b.priority] ?? 0;
              if (pb !== pa) return pb - pa;
              if (!a.dueTime && !b.dueTime) return 0;
              if (!a.dueTime) return 1;
              if (!b.dueTime) return -1;
              return new Date(a.dueTime).getTime() - new Date(b.dueTime).getTime();
            });

          if (agentTasks.length === 0) return null;

          return {
            incident: {
              id: inc.id,
              title: inc.title,
              severity: inc.severity,
              status: inc.status,
              region: inc.region,
            },
            travellers: inc.travellers.map((t) => ({ id: t.id, travellerName: t.travellerName, travellerRef: t.travellerRef })),
            clients: inc.clients.map((c) => ({ id: c.id, clientName: c.clientName })),
            sources: (sources[inc.id] ?? []).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
            tasks: agentTasks,
            communications: communications[inc.id] ?? [],
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => {
          const sa = SEVERITY_ORDER[a.incident.severity] ?? 0;
          const sb = SEVERITY_ORDER[b.incident.severity] ?? 0;
          if (sb !== sa) return sb - sa;
          // Use the incident's createdAt from the full incidents array
          const incA = incidents.find((i) => i.id === a.incident.id);
          const incB = incidents.find((i) => i.id === b.incident.id);
          return new Date(incB?.createdAt ?? 0).getTime() - new Date(incA?.createdAt ?? 0).getTime();
        });

      return result;
    },
  },
};
