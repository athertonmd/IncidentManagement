import React, { useState } from 'react';
import type { Communication } from '@incident-manager/shared';
import type { TaskWithOverdue } from '../api/tasks.js';
import type { IncidentGroup } from '../api/groups.js';
import AssignmentPicker from './AssignmentPicker.js';

interface Props {
  groups: IncidentGroup[];
  tasks: TaskWithOverdue[];
  communications: Communication[];
  incidentId: string;
  onTaskStatusChange: (taskId: string, status: string) => Promise<void>;
  onTaskReassign?: (taskId: string, selection: { type: 'agent' | 'group'; id: string; displayName: string }) => Promise<void>;
}

const TASK_STATUS_OPTIONS = ['new', 'assigned', 'in_progress', 'blocked', 'completed'] as const;
type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ['assigned'],
  assigned: ['in_progress'],
  in_progress: ['blocked', 'completed'],
  blocked: ['in_progress'],
  completed: [],
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  new: { bg: '#f3f4f6', text: '#374151' },
  assigned: { bg: '#dbeafe', text: '#1d4ed8' },
  in_progress: { bg: '#fef3c7', text: '#92400e' },
  blocked: { bg: '#fee2e2', text: '#dc2626' },
  completed: { bg: '#d1fae5', text: '#065f46' },
};

export default function AgentGroupGrid({ groups, tasks, communications, incidentId: _incidentId, onTaskStatusChange, onTaskReassign }: Props) {
  if (groups.length === 0) {
    return <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No groups assigned to this incident.</p>;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16, marginBottom: 24 }}>
      {groups.map((group) => {
        const groupTasks = tasks.filter((t) => t.groupId === group.id);
        const allComplete = groupTasks.length > 0 && groupTasks.every((t) => t.status === 'completed');

        return (
          <div key={group.id} style={{ background: '#fff', border: `1px solid ${allComplete ? '#6ee7b7' : '#e5e7eb'}`, borderRadius: 8, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>{group.name}</h3>
              {allComplete && <span style={{ color: '#065f46', fontSize: 12, fontWeight: 600 }}>✓ Complete</span>}
            </div>

            {groupTasks.length === 0 ? (
              <p style={{ color: '#d97706', fontSize: 13, margin: '8px 0', fontWeight: 500 }}>⚠ No tasks assigned</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {groupTasks.map((task) => {
                  const linkedComms = communications.filter((c) => c.taskId === task.id && c.status === 'acknowledged');
                  return (
                    <TaskRow
                      key={task.id}
                      task={task}
                      linkedAcknowledgedComms={linkedComms.length}
                      onStatusChange={onTaskStatusChange}
                      onReassign={onTaskReassign}
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TaskRow({ task, linkedAcknowledgedComms, onStatusChange, onReassign }: {
  task: TaskWithOverdue;
  linkedAcknowledgedComms: number;
  onStatusChange: (taskId: string, status: string) => Promise<void>;
  onReassign?: (taskId: string, selection: { type: 'agent' | 'group'; id: string; displayName: string }) => Promise<void>;
}) {
  const allowedNext = ALLOWED_TRANSITIONS[task.status] ?? [];
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tooltip, setTooltip] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    void onStatusChange(task.id, e.target.value);
  };

  const handleAssigneeClick = () => {
    if (task.status === 'completed') {
      setTooltip(true);
      setTimeout(() => setTooltip(false), 2000);
      return;
    }
    setPickerOpen(true);
  };

  const handleReassign = (selection: { type: 'agent' | 'group'; id: string; displayName: string }) => {
    setPickerOpen(false);
    if (onReassign) void onReassign(task.id, selection);
  };

  const assigneeLabel = task.agentId ? `👤 Agent: ${task.agentId}` : `👥 Group: ${task.groupId}`;

  return (
    <div style={{
      padding: '10px 12px',
      background: task.isOverdue ? '#fff7ed' : '#f9fafb',
      border: `1px solid ${task.isOverdue ? '#fed7aa' : '#e5e7eb'}`,
      borderRadius: 6,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>{task.title}</span>
            {task.isOverdue && <span style={{ color: '#dc2626', fontSize: 11, fontWeight: 600 }}>⚠ OVERDUE</span>}
            {linkedAcknowledgedComms > 0 && (
              <span style={{ color: '#065f46', fontSize: 11, background: '#d1fae5', padding: '1px 6px', borderRadius: 8 }}>
                ✓ {linkedAcknowledgedComms} comms
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#6b7280' }}>Priority: {task.priority}</span>
            {task.dueTime && (
              <span style={{ fontSize: 11, color: task.isOverdue ? '#dc2626' : '#6b7280' }}>
                Due: {new Date(task.dueTime).toLocaleString()}
              </span>
            )}
            <span style={{ position: 'relative', display: 'inline-block' }}>
              <span
                onClick={handleAssigneeClick}
                style={{ fontSize: 11, color: '#2563eb', cursor: 'pointer', textDecoration: 'underline' }}
              >
                {assigneeLabel}
              </span>
              {tooltip && (
                <span style={{
                  position: 'absolute', bottom: '100%', left: 0, background: '#374151', color: '#fff',
                  padding: '4px 8px', borderRadius: 4, fontSize: 11, whiteSpace: 'nowrap', zIndex: 20,
                }}>
                  Completed tasks cannot be reassigned
                </span>
              )}
            </span>
          </div>
          {pickerOpen && (
            <div style={{ marginTop: 6, maxWidth: 280 }}>
              <AssignmentPicker
                value={task.agentId ? { type: 'agent', id: task.agentId } : { type: 'group', id: task.groupId }}
                onSelect={handleReassign}
                placeholder="Reassign to…"
              />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{
            ...STATUS_COLORS[task.status],
            padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 500,
            background: STATUS_COLORS[task.status]?.bg,
            color: STATUS_COLORS[task.status]?.text,
          }}>
            {task.status.replace('_', ' ')}
          </span>
          {allowedNext.length > 0 && (
            <select
              value=""
              onChange={handleChange}
              style={{ fontSize: 11, padding: '2px 4px' }}
              aria-label={`Change status of ${task.title}`}
            >
              <option value="" disabled>Move to…</option>
              {allowedNext.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}
