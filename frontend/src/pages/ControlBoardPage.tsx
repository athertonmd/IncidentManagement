import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Communication, AuditLog, IncidentStatus, Severity } from '@incident-manager/shared';
import { useAuth } from '../context/AuthContext.js';
import { useApis } from '../context/ApiContext.js';
import type { IncidentDetail } from '../api/incidents.js';
import type { TaskWithOverdue } from '../api/tasks.js';
import type { IncidentGroup } from '../api/groups.js';
import IncidentSummaryHeader from '../components/IncidentSummaryHeader.js';
import CommunicationCoverageBanner from '../components/CommunicationCoverageBanner.js';
import AgentGroupGrid from '../components/AgentGroupGrid.js';
import CommunicationLog from '../components/CommunicationLog.js';
import AuditTimeline from '../components/AuditTimeline.js';
import DataSourcesPanel from '../components/DataSourcesPanel.js';
import AssignmentPicker from '../components/AssignmentPicker.js';

export default function ControlBoardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { incidentsApi, tasksApi, communicationsApi, auditApi, groupsApi } = useApis();
  const { getAccessToken } = useAuth();

  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [tasks, setTasks] = useState<TaskWithOverdue[]>([]);
  const [communications, setCommunications] = useState<Communication[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLog[]>([]);
  const [groups, setGroups] = useState<IncidentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Task creation form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Severity>('medium');
  const [newTaskAssignee, setNewTaskAssignee] = useState<{ type: 'agent' | 'group'; id: string; displayName: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const sseRef = useRef<EventSource | null>(null);

  const loadAll = useCallback(async () => {
    if (!id) return;
    try {
      const [inc, t, c, a, g] = await Promise.all([
        incidentsApi.get(id),
        tasksApi.list(id),
        communicationsApi.list(id),
        auditApi.list(id),
        groupsApi.listForIncident(id),
      ]);
      setIncident(inc);
      setTasks(t);
      setCommunications(c);
      setAuditEntries(a);
      setGroups(g);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load incident');
    } finally {
      setLoading(false);
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // SSE connection for real-time updates (17.7)
  useEffect(() => {
    if (!id) return;
    const token = getAccessToken();
    const url = `/api/events${token ? `?token=${encodeURIComponent(token)}` : ''}`;
    const es = new EventSource(url);
    sseRef.current = es;

    es.addEventListener('incident_updated', (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data as string) as { incidentId: string };
        if (data.incidentId === id) {
          void loadAll();
        }
      } catch {
        // ignore parse errors
      }
    });

    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [id, getAccessToken, loadAll]);

  const handleIncidentUpdate = async (body: { status?: IncidentStatus; severity?: Severity }) => {
    if (!id) return;
    const updated = await incidentsApi.update(id, body);
    setIncident((prev) => prev ? { ...prev, ...updated } : prev);
  };

  const handleTaskStatusChange = async (taskId: string, status: string) => {
    if (!id) return;
    const updated = await tasksApi.update(id, taskId, { status: status as TaskWithOverdue['status'] });
    setTasks((prev) => prev.map((t) => t.id === taskId ? updated : t));
    // Refresh audit log
    const a = await auditApi.list(id);
    setAuditEntries(a);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newTaskTitle.trim() || !newTaskAssignee) return;
    setCreating(true);
    try {
      const body: { title: string; priority: Severity; groupId: string; agentId?: string } = newTaskAssignee.type === 'agent'
        ? { title: newTaskTitle.trim(), priority: newTaskPriority, groupId: groups[0]?.id ?? '', agentId: newTaskAssignee.id }
        : { title: newTaskTitle.trim(), priority: newTaskPriority, groupId: newTaskAssignee.id };
      await tasksApi.create(id, body);
      setNewTaskTitle('');
      setNewTaskPriority('medium');
      setNewTaskAssignee(null);
      // Refresh tasks and audit
      const [t, a] = await Promise.all([tasksApi.list(id), auditApi.list(id)]);
      setTasks(t);
      setAuditEntries(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setCreating(false);
    }
  };

  const handleTaskReassign = async (taskId: string, selection: { type: 'agent' | 'group'; id: string; displayName: string }) => {
    if (!id) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const prevTask = { ...task };
    try {
      let updateBody: { agentId?: string; groupId?: string };
      if (selection.type === 'agent') {
        updateBody = { agentId: selection.id };
      } else {
        updateBody = { groupId: selection.id, agentId: undefined };
      }
      // Optimistic update
      setTasks((prev) => prev.map((t) => {
        if (t.id !== taskId) return t;
        if (selection.type === 'agent') return { ...t, agentId: selection.id };
        return { ...t, groupId: selection.id, agentId: undefined };
      }));
      const updated = await tasksApi.update(id, taskId, updateBody);
      setTasks((prev) => prev.map((t) => t.id === taskId ? updated : t));
      const a = await auditApi.list(id);
      setAuditEntries(a);
    } catch (err) {
      // Revert on error
      setTasks((prev) => prev.map((t) => t.id === taskId ? prevTask : t));
      setError(err instanceof Error ? err.message : 'Failed to reassign task');
    }
  };

  if (loading) return <div style={{ padding: 40 }}>Loading…</div>;
  if (error || !incident) return <div style={{ padding: 40, color: '#dc2626' }}>{error ?? 'Incident not found'}</div>;

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, marginBottom: 16 }}>
        ← Back to Dashboard
      </button>

      <IncidentSummaryHeader incident={incident} onUpdate={handleIncidentUpdate} />
      <CommunicationCoverageBanner incident={incident} communications={communications} />

      <DataSourcesPanel incidentId={id!} />

      {/* Inline Task Creation Form */}
      <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Create Task</h3>
        <form onSubmit={handleCreateTask} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 200px' }}>
            <label htmlFor="new-task-title" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Title</label>
            <input
              id="new-task-title"
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Task title"
              style={{ width: '100%', padding: '6px 8px', boxSizing: 'border-box' }}
            />
            {newTaskTitle.length === 0 && creating === false && (
              <span style={{ fontSize: 11, color: '#6b7280' }}>Title is required</span>
            )}
          </div>
          <div style={{ flex: '0 0 120px' }}>
            <label htmlFor="new-task-priority" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Priority</label>
            <select
              id="new-task-priority"
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as Severity)}
              style={{ width: '100%', padding: '6px 8px' }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div style={{ flex: '1 1 220px' }}>
            <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Assignee</label>
            <AssignmentPicker
              value={newTaskAssignee ? { type: newTaskAssignee.type, id: newTaskAssignee.id } : null}
              onSelect={setNewTaskAssignee}
              placeholder="Select agent or group…"
            />
          </div>
          <button
            type="submit"
            disabled={!newTaskTitle.trim() || !newTaskAssignee || creating}
            style={{
              padding: '6px 16px', background: (!newTaskTitle.trim() || !newTaskAssignee) ? '#9ca3af' : '#2563eb',
              color: '#fff', border: 'none', borderRadius: 4, cursor: (!newTaskTitle.trim() || !newTaskAssignee) ? 'not-allowed' : 'pointer',
            }}
          >
            {creating ? 'Creating…' : 'Create Task'}
          </button>
        </form>
      </div>

      <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Agent Groups</h3>
      <AgentGroupGrid
        groups={groups}
        tasks={tasks}
        communications={communications}
        incidentId={id!}
        onTaskStatusChange={handleTaskStatusChange}
        onTaskReassign={handleTaskReassign}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <CommunicationLog communications={communications} />
        <AuditTimeline entries={auditEntries} />
      </div>
    </div>
  );
}
