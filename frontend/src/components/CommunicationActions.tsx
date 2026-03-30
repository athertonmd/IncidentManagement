import React, { useState } from 'react';
import { useApis } from '../context/ApiContext.js';

interface Recipient {
  type: 'traveller' | 'client';
  id: string;
  label: string;
}

interface Props {
  incidentId: string;
  taskId: string;
  travellers: { id: string; travellerName: string; travellerRef: string | null }[];
  clients: { id: string; clientName: string }[];
  readOnly?: boolean;
  onCreated?: () => void;
}

export default function CommunicationActions({ incidentId, taskId, travellers, clients, readOnly, onCreated }: Props) {
  const { communicationsApi } = useApis();
  const [picking, setPicking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  if (readOnly) return null;

  const recipients: Recipient[] = [
    ...travellers.map((t) => ({ type: 'traveller' as const, id: t.travellerRef ?? t.id, label: `${t.travellerName}${t.travellerRef ? ` (${t.travellerRef})` : ''}` })),
    ...clients.map((c) => ({ type: 'client' as const, id: c.id, label: c.clientName })),
  ];

  const handleSend = async (channel: string, recipient: Recipient) => {
    setSending(true);
    setError(null);
    try {
      await communicationsApi.create(incidentId, {
        recipientType: recipient.type,
        recipientId: recipient.id,
        channel,
        taskId,
      });
      setPicking(null);
      onCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create communication');
    } finally {
      setSending(false);
    }
  };

  const buttons = [
    { label: 'Send Email', channel: 'email' },
    { label: 'Send SMS', channel: 'sms' },
    { label: 'Log Call', channel: 'phone' },
  ];

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {buttons.map((b) => (
          <button
            key={b.channel}
            onClick={() => setPicking(picking === b.channel ? null : b.channel)}
            style={{
              padding: '3px 10px', fontSize: 12, background: picking === b.channel ? '#1d4ed8' : '#2563eb',
              color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer',
            }}
          >
            {b.label}
          </button>
        ))}
      </div>
      {picking && (
        <div style={{ marginTop: 6, padding: 8, background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 6 }}>
          <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 500 }}>Select recipient:</p>
          {recipients.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: 12, margin: 0 }}>No recipients available.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {recipients.map((r) => (
                <button
                  key={`${r.type}-${r.id}`}
                  onClick={() => { void handleSend(picking, r); }}
                  disabled={sending}
                  style={{ textAlign: 'left', padding: '4px 8px', fontSize: 12, background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, cursor: 'pointer' }}
                >
                  {r.label} <span style={{ color: '#9ca3af' }}>({r.type})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {error && <p style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>{error}</p>}
    </div>
  );
}
