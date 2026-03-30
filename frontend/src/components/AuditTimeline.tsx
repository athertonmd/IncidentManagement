import type { AuditLog } from '@incident-manager/shared';

interface Props {
  entries: AuditLog[];
}

const ACTION_LABELS: Record<string, string> = {
  incident_created: 'Incident created',
  incident_updated: 'Incident updated',
  task_created: 'Task created',
  task_assigned: 'Task assigned',
  task_status_changed: 'Task status changed',
  agent_assigned: 'Agent assigned',
  communication_created: 'Communication recorded',
  communication_status_changed: 'Communication status changed',
  group_assigned: 'Group assigned',
};

export default function AuditTimeline({ entries }: Props) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Audit Log ({entries.length})</h3>
      {entries.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 13 }}>No audit entries yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {entries.map((entry, i) => (
            <div key={entry.id} style={{ display: 'flex', gap: 12, paddingBottom: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#2563eb', marginTop: 4, flexShrink: 0 }} />
                {i < entries.length - 1 && <div style={{ width: 2, flex: 1, background: '#e5e7eb', marginTop: 2 }} />}
              </div>
              <div style={{ flex: 1, paddingBottom: 4 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>
                  {ACTION_LABELS[entry.action] ?? entry.action}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  by {entry.actorName} · {new Date(entry.createdAt).toLocaleString()}
                </div>
                {Object.keys(entry.metadata).length > 0 && (
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2, fontFamily: 'monospace' }}>
                    {JSON.stringify(entry.metadata)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
