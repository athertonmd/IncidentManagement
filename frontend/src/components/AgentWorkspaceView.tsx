import React from 'react';
import type { InternalMessage, Communication } from '@incident-manager/shared';
import type { AgentTasksIncident } from '../context/ApiContext.js';
import type { TaskWithOverdue } from '../api/tasks.js';
import RecipientList from './RecipientList.js';
import AlertContentPanel from './AlertContentPanel.js';
import CommunicationActions from './CommunicationActions.js';
import InternalMessagePanel from './InternalMessagePanel.js';

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#ca8a04',
  low: '#16a34a',
};

interface Props {
  incidents: AgentTasksIncident[];
  header: React.ReactNode;
  readOnly: boolean;
  showMessageForm: boolean;
  currentUserId: string;
  currentUserGroupIds: string[];
  messagesMap: Record<string, InternalMessage[]>;
  onSendMessage?: (incidentId: string, body: { recipientType: string; recipientId: string; body: string }) => Promise<void>;
  onCommunicationCreated?: () => void;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, { bg: string; fg: string }> = {
    open: { bg: '#dcfce7', fg: '#166534' },
    monitoring: { bg: '#fef9c3', fg: '#854d0e' },
    resolved: { bg: '#e5e7eb', fg: '#6b7280' },
    closed: { bg: '#f3f4f6', fg: '#9ca3af' },
  };
  const c = colors[status] ?? colors.open;
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600, background: c.bg, color: c.fg }}>{status}</span>;
}

function TaskCard({ task, incident, readOnly, onCommunicationCreated }: {
  task: TaskWithOverdue;
  incident: AgentTasksIncident;
  readOnly: boolean;
  onCommunicationCreated?: () => void;
}) {
  const taskComms = incident.communications.filter((c: Communication) => c.taskId === task.id);

  return (
    <div style={{
      padding: 12, background: '#fff', border: `1px solid ${task.isOverdue ? '#fca5a5' : '#e5e7eb'}`,
      borderRadius: 8, marginBottom: 8,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>{task.title}</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {task.isOverdue && <span style={{ color: '#dc2626', fontSize: 11, fontWeight: 600 }}>OVERDUE</span>}
          <span style={{
            padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600,
            background: SEVERITY_COLORS[task.priority] ?? '#6b7280', color: '#fff',
          }}>
            {task.priority}
          </span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>{task.status}</span>
        </div>
      </div>
      {task.description && <p style={{ margin: '4px 0', fontSize: 13, color: '#6b7280' }}>{task.description}</p>}
      {task.dueTime && (
        <p style={{ margin: '4px 0', fontSize: 12, color: task.isOverdue ? '#dc2626' : '#9ca3af' }}>
          Due: {new Date(task.dueTime).toLocaleString()}
        </p>
      )}

      {/* Communication status list */}
      {taskComms.length > 0 ? (
        <div style={{ marginTop: 6 }}>
          {taskComms.map((c: Communication) => (
            <div key={c.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, padding: '2px 0' }}>
              <span>{c.channel}</span>
              <span style={{ color: '#6b7280' }}>{c.recipientType}: {c.recipientId}</span>
              <span style={{
                color: c.status === 'acknowledged' || c.status === 'sent' ? '#16a34a' : c.status === 'failed' ? '#dc2626' : '#9ca3af',
                fontWeight: 500,
              }}>
                {c.status}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ fontSize: 12, color: '#9ca3af', margin: '4px 0' }}>No communications</p>
      )}

      <CommunicationActions
        incidentId={incident.incident.id}
        taskId={task.id}
        travellers={incident.travellers}
        clients={incident.clients}
        readOnly={readOnly}
        onCreated={onCommunicationCreated}
      />
    </div>
  );
}

export default function AgentWorkspaceView({
  incidents, header, readOnly, showMessageForm, messagesMap,
  onSendMessage, onCommunicationCreated,
}: Props) {
  if (incidents.length === 0) {
    return (
      <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
        {header}
        <p style={{ color: '#9ca3af', fontSize: 14, fontStyle: 'italic', marginTop: 24 }}>
          No tasks are currently assigned.
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      {header}
      {incidents.map((entry, idx) => {
        const deEmphasize = entry.incident.status === 'resolved' || entry.incident.status === 'closed';
        const msgs = messagesMap[entry.incident.id] ?? [];

        return (
          <div
            key={entry.incident.id}
            style={{
              marginTop: 20, padding: 16, border: '1px solid #e5e7eb', borderRadius: 10,
              opacity: deEmphasize ? 0.6 : 1,
            }}
          >
            {/* Incident header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span style={{
                width: 10, height: 10, borderRadius: '50%', display: 'inline-block',
                background: SEVERITY_COLORS[entry.incident.severity] ?? '#6b7280',
              }} />
              <h3 style={{ margin: 0, fontSize: 16 }}>{entry.incident.title}</h3>
              <StatusBadge status={entry.incident.status} />
              <span style={{ fontSize: 12, color: '#6b7280' }}>{entry.incident.region}</span>
            </div>

            <RecipientList travellers={entry.travellers} clients={entry.clients} />
            <AlertContentPanel sources={entry.sources} defaultExpanded={idx === 0} />

            {/* Tasks */}
            {entry.tasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                incident={entry}
                readOnly={readOnly}
                onCommunicationCreated={onCommunicationCreated}
              />
            ))}

            <InternalMessagePanel
              messages={msgs}
              showForm={showMessageForm}
              incidentId={entry.incident.id}
              onSend={onSendMessage ? (body) => onSendMessage(entry.incident.id, body) : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
