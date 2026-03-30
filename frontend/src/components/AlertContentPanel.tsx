import React, { useState } from 'react';
import type { IncidentSource } from '@incident-manager/shared';

interface Props {
  sources: IncidentSource[];
  defaultExpanded?: boolean;
}

export default function AlertContentPanel({ sources, defaultExpanded = false }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div style={{ marginBottom: 12, border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 14px', background: '#f9fafb', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
        }}
        aria-expanded={expanded}
      >
        <span>Alert Content ({sources.length})</span>
        <span>{expanded ? '▾' : '▸'}</span>
      </button>
      {expanded && (
        <div style={{ padding: '12px 14px' }}>
          {sources.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: 13, fontStyle: 'italic', margin: 0 }}>No alert content available for this incident.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {sources.map((s) => (
                <div key={s.id} style={{ borderBottom: '1px solid #f3f4f6', paddingBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{s.sourceName}</span>
                    <a
                      href={s.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#2563eb', fontSize: 12, textDecoration: 'none' }}
                    >
                      View source ↗
                    </a>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.5 }}>{s.aiSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
