import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Incident, IncidentStatus, Severity } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';
import PerformancePanel from '../components/PerformancePanel.js';

const SEVERITY_ORDER: Record<Severity, number> = { critical: 4, high: 3, medium: 2, low: 1 };

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#d97706',
  low: '#16a34a',
};

const STATUS_OPTIONS: IncidentStatus[] = ['open', 'monitoring', 'resolved', 'closed'];
const SEVERITY_OPTIONS: Severity[] = ['critical', 'high', 'medium', 'low'];

// Extended incident type with dashboard-specific computed fields
interface DashboardIncident extends Incident {
  taskCount?: number;
  overdueTaskCount?: number;
  hasComms?: boolean;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { incidentsApi: api } = useApis();

  const [incidents, setIncidents] = useState<DashboardIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('');
  const [regionFilter, setRegionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.list({
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
        region: regionFilter || undefined,
        search: search || undefined,
      });
      setIncidents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, regionFilter, search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const clearFilters = () => {
    setStatusFilter('');
    setSeverityFilter('');
    setRegionFilter('');
    setSearch('');
    setSearchInput('');
  };

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Incidents</h1>
        <button
          onClick={() => navigate('/incidents/new')}
          style={{ padding: '8px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
        >
          + New Incident
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'flex-end' }}>
        <div>
          <label htmlFor="status-filter" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Status</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | '')}
            style={{ padding: '6px 8px' }}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="severity-filter" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Severity</label>
          <select
            id="severity-filter"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as Severity | '')}
            style={{ padding: '6px 8px' }}
          >
            <option value="">All</option>
            {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="region-filter" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Region</label>
          <input
            id="region-filter"
            type="text"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            placeholder="e.g. EMEA"
            style={{ padding: '6px 8px' }}
          />
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div>
            <label htmlFor="search-input" style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Search</label>
            <input
              id="search-input"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Title or client name"
              style={{ padding: '6px 8px', width: 200 }}
            />
          </div>
          <button type="submit" style={{ padding: '6px 12px' }}>Search</button>
        </form>

        {(statusFilter || severityFilter || regionFilter || search) && (
          <button onClick={clearFilters} style={{ padding: '6px 12px', alignSelf: 'flex-end' }}>
            Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      {loading && <p>Loading incidents…</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && !error && incidents.length === 0 && (
        <p style={{ color: '#6b7280' }}>No incidents found.</p>
      )}

      {!loading && !error && incidents.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Severity</th>
              <th style={thStyle}>Region</th>
              <th style={thStyle}>Tasks</th>
              <th style={thStyle}>Overdue</th>
              <th style={thStyle}>Comms</th>
            </tr>
          </thead>
          <tbody>
            {[...incidents]
              .sort((a, b) => {
                const sd = SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
                if (sd !== 0) return sd;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
              })
              .map((incident) => (
                <IncidentRow
                  key={incident.id}
                  incident={incident}
                  onClick={() => navigate(`/incidents/${incident.id}`)}
                />
              ))}
          </tbody>
        </table>
      )}

      <PerformancePanel />
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '2px solid #e5e7eb',
  fontWeight: 600,
};

function IncidentRow({ incident, onClick }: { incident: DashboardIncident; onClick: () => void }) {
  const hasOverdue = (incident.overdueTaskCount ?? 0) > 0;
  const noComms = incident.hasComms === false;

  return (
    <tr
      onClick={onClick}
      style={{ cursor: 'pointer', borderBottom: '1px solid #e5e7eb' }}
      onMouseEnter={(e: React.MouseEvent<HTMLTableRowElement>) => (e.currentTarget.style.background = '#f9fafb')}
      onMouseLeave={(e: React.MouseEvent<HTMLTableRowElement>) => (e.currentTarget.style.background = '')}
    >
      <td style={tdStyle}>
        <span style={{ fontWeight: 500 }}>{incident.title}</span>
      </td>
      <td style={tdStyle}>
        <StatusBadge status={incident.status} />
      </td>
      <td style={tdStyle}>
        <span style={{ color: SEVERITY_COLORS[incident.severity], fontWeight: 600, textTransform: 'uppercase', fontSize: 12 }}>
          {incident.severity}
        </span>
      </td>
      <td style={tdStyle}>{incident.region}</td>
      <td style={tdStyle}>{incident.taskCount ?? '—'}</td>
      <td style={tdStyle}>
        {hasOverdue ? (
          <span style={{ color: '#dc2626', fontWeight: 600 }}>⚠ {incident.overdueTaskCount}</span>
        ) : (
          <span style={{ color: '#6b7280' }}>—</span>
        )}
      </td>
      <td style={tdStyle}>
        {noComms ? (
          <span style={{ color: '#d97706', fontWeight: 600 }}>⚠ No comms</span>
        ) : (
          <span style={{ color: '#16a34a' }}>✓</span>
        )}
      </td>
    </tr>
  );
}

const tdStyle: React.CSSProperties = { padding: '10px 12px' };

function StatusBadge({ status }: { status: IncidentStatus }) {
  const colors: Record<IncidentStatus, { bg: string; text: string }> = {
    open: { bg: '#dbeafe', text: '#1d4ed8' },
    monitoring: { bg: '#fef3c7', text: '#92400e' },
    resolved: { bg: '#d1fae5', text: '#065f46' },
    closed: { bg: '#f3f4f6', text: '#6b7280' },
  };
  const { bg, text } = colors[status];
  return (
    <span style={{ background: bg, color: text, padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 500 }}>
      {status}
    </span>
  );
}
