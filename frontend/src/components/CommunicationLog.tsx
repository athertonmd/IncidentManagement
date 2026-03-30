import type { Communication } from '@incident-manager/shared';

interface Props {
  communications: Communication[];
}

const STATUS_COLORS: Record<string, string> = {
  not_started: '#6b7280',
  sent: '#2563eb',
  acknowledged: '#16a34a',
  failed: '#dc2626',
};

export default function CommunicationLog({ communications }: Props) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 20 }}>
      <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Communications ({communications.length})</h3>
      {communications.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 13 }}>No communications recorded.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {communications.map((c) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#f9fafb', borderRadius: 6, fontSize: 13 }}>
              <div>
                <span style={{ fontWeight: 500 }}>{c.recipientType === 'traveller' ? '👤' : '🏢'} {c.recipientId}</span>
                <span style={{ color: '#6b7280', marginLeft: 8 }}>via {c.channel}</span>
                {c.taskId && <span style={{ color: '#6b7280', marginLeft: 8, fontSize: 11 }}>linked to task</span>}
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ color: STATUS_COLORS[c.status] ?? '#6b7280', fontWeight: 500, fontSize: 12 }}>
                  {c.status.replace('_', ' ')}
                </span>
                <span style={{ color: '#9ca3af', fontSize: 11 }}>{new Date(c.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
