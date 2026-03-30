import React, { useState } from 'react';

interface Props {
  travellers: { id: string; travellerName: string; travellerRef: string | null }[];
  clients: { id: string; clientName: string }[];
}

export default function RecipientList({ travellers, clients }: Props) {
  const [expanded, setExpanded] = useState(false);
  const COLLAPSE_AT = 5;

  if (travellers.length === 0 && clients.length === 0) {
    return <p style={{ color: '#9ca3af', fontSize: 13, fontStyle: 'italic', margin: '8px 0' }}>No recipients listed for this incident.</p>;
  }

  const visibleTravellers = expanded ? travellers : travellers.slice(0, COLLAPSE_AT);
  const remaining = travellers.length - COLLAPSE_AT;

  return (
    <div style={{ marginBottom: 12 }}>
      <h4 style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 600 }}>Recipients</h4>
      {travellers.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Travellers</span>
          <ul style={{ margin: '4px 0', padding: 0, listStyle: 'none' }}>
            {visibleTravellers.map((t) => (
              <li key={t.id} style={{ fontSize: 13, padding: '2px 0' }}>
                {t.travellerName}{t.travellerRef ? ` (${t.travellerRef})` : ''}
              </li>
            ))}
          </ul>
          {travellers.length > COLLAPSE_AT && (
            <button
              onClick={() => setExpanded(!expanded)}
              style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: 12, padding: 0 }}
            >
              {expanded ? 'Show less' : `+${remaining} more traveller${remaining > 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      )}
      {clients.length > 0 && (
        <div>
          <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Clients</span>
          <ul style={{ margin: '4px 0', padding: 0, listStyle: 'none' }}>
            {clients.map((c) => (
              <li key={c.id} style={{ fontSize: 13, padding: '2px 0' }}>{c.clientName}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
