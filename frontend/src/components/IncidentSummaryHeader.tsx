import React from 'react';
import type { IncidentStatus, Severity } from '@incident-manager/shared';
import type { IncidentDetail } from '../api/incidents.js';

interface Props {
  incident: IncidentDetail;
  onUpdate: (body: { status?: IncidentStatus; severity?: Severity }) => Promise<void>;
}

const STATUS_OPTIONS: IncidentStatus[] = ['open', 'monitoring', 'resolved', 'closed'];
const SEVERITY_OPTIONS: Severity[] = ['low', 'medium', 'high', 'critical'];

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#dc2626', high: '#ea580c', medium: '#d97706', low: '#16a34a',
};

export default function IncidentSummaryHeader({ incident, onUpdate }: Props) {
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    void onUpdate({ status: e.target.value as IncidentStatus });
  };

  const handleSeverityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    void onUpdate({ severity: e.target.value as Severity });
  };

  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 20, marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: '0 0 8px', fontSize: 22 }}>{incident.title}</h2>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#6b7280' }}>
            <span>Region: <strong style={{ color: '#111' }}>{incident.region}</strong></span>
            <span>Created: <strong style={{ color: '#111' }}>{new Date(incident.createdAt).toLocaleString()}</strong></span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <label htmlFor="status-select" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>Status</label>
            <select id="status-select" value={incident.status} onChange={handleStatusChange} style={{ padding: '4px 8px', fontSize: 13 }}>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="severity-select" style={{ fontSize: 12, display: 'block', marginBottom: 2 }}>Severity</label>
            <select id="severity-select" value={incident.severity} onChange={handleSeverityChange} style={{ padding: '4px 8px', fontSize: 13, color: SEVERITY_COLORS[incident.severity], fontWeight: 600 }}>
              {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, marginTop: 16, flexWrap: 'wrap', fontSize: 13 }}>
        <div>
          <span style={{ color: '#6b7280' }}>Clients: </span>
          {incident.clients.length === 0
            ? <span style={{ color: '#9ca3af' }}>None</span>
            : incident.clients.map((c) => (
              <span key={c.id} style={{ background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: 10, marginRight: 4, fontSize: 12 }}>{c.clientName}</span>
            ))}
        </div>
        <div>
          <span style={{ color: '#6b7280' }}>Travellers: </span>
          <strong>{incident.travellers.length}</strong>
        </div>
      </div>
    </div>
  );
}
