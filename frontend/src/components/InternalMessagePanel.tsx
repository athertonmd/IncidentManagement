import React, { useState } from 'react';
import type { InternalMessage } from '@incident-manager/shared';

interface Props {
  messages: InternalMessage[];
  showForm?: boolean;
  incidentId: string;
  onSend?: (body: { recipientType: string; recipientId: string; body: string }) => Promise<void>;
}

export default function InternalMessagePanel({ messages, showForm, incidentId, onSend }: Props) {
  const [recipientType, setRecipientType] = useState<'agent' | 'group'>('agent');
  const [recipientId, setRecipientId] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = [...messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId.trim() || !body.trim() || !onSend) return;
    setSending(true);
    setError(null);
    try {
      await onSend({ recipientType, recipientId: recipientId.trim(), body: body.trim() });
      setBody('');
      setRecipientId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ marginTop: 12, border: '1px solid #e5e7eb', borderRadius: 8, padding: 14 }}>
      <h4 style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 600 }}>Internal Messages</h4>

      {showForm && onSend && (
        <form onSubmit={(e) => { void handleSubmit(e); }} style={{ marginBottom: 12, padding: 10, background: '#f9fafb', borderRadius: 6 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <select
              value={recipientType}
              onChange={(e) => setRecipientType(e.target.value as 'agent' | 'group')}
              style={{ padding: '4px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4 }}
              aria-label="Recipient type"
            >
              <option value="agent">Agent</option>
              <option value="group">Group</option>
            </select>
            <input
              type="text"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              placeholder="Recipient ID"
              style={{ flex: 1, padding: '4px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4 }}
              aria-label="Recipient ID"
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Type a message…"
              style={{ flex: 1, padding: '4px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4 }}
              aria-label="Message body"
            />
            <button
              type="submit"
              disabled={sending || !body.trim() || !recipientId.trim()}
              style={{ padding: '4px 12px', fontSize: 12, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
            >
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
          {error && <p style={{ color: '#dc2626', fontSize: 11, marginTop: 4 }}>{error}</p>}
        </form>
      )}

      {sorted.length === 0 ? (
        <p style={{ color: '#9ca3af', fontSize: 13, fontStyle: 'italic', margin: 0 }}>No internal messages.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sorted.map((msg) => (
            <div key={msg.id} style={{ padding: '8px 10px', background: '#f9fafb', borderRadius: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{msg.senderName}</span>
                <span style={{ fontSize: 11, color: '#9ca3af' }}>{new Date(msg.createdAt).toLocaleString()}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#374151' }}>{msg.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
