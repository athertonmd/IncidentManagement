import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Severity } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';

const SEVERITY_OPTIONS: Severity[] = ['low', 'medium', 'high', 'critical'];

export default function NewIncidentPage() {
  const navigate = useNavigate();
  const { incidentsApi: api } = useApis();

  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [region, setRegion] = useState('');
  const [clientInput, setClientInput] = useState('');
  const [clients, setClients] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Title is required';
    if (!region.trim()) e.region = 'Region is required';
    if (clients.length === 0) e.clients = 'At least one client is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const addClient = () => {
    const trimmed = clientInput.trim();
    if (!trimmed) return;
    if (clients.includes(trimmed)) return;
    setClients((prev) => [...prev, trimmed]);
    setClientInput('');
    setErrors((prev) => ({ ...prev, clients: '' }));
  };

  const removeClient = (name: string) => {
    setClients((prev) => prev.filter((c) => c !== name));
  };

  const handleClientKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addClient();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const incident = await api.create({ title: title.trim(), severity, region: region.trim(), clients });
      navigate(`/incidents/${incident.id}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to create incident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', padding: '0 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>
          ← Back
        </button>
        <h1 style={{ margin: 0 }}>New Incident</h1>
      </div>

      <form onSubmit={(e) => { void handleSubmit(e); }} noValidate>
        {/* Title */}
        <div style={fieldStyle}>
          <label htmlFor="title" style={labelStyle}>Title *</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. LHR Mass Cancellation – Storm Ciara"
            style={{ ...inputStyle, borderColor: errors.title ? '#dc2626' : '#d1d5db' }}
          />
          {errors.title && <span style={errorStyle}>{errors.title}</span>}
        </div>

        {/* Severity */}
        <div style={fieldStyle}>
          <label htmlFor="severity" style={labelStyle}>Severity *</label>
          <select
            id="severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
            style={inputStyle}
          >
            {SEVERITY_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>

        {/* Region */}
        <div style={fieldStyle}>
          <label htmlFor="region" style={labelStyle}>Region *</label>
          <input
            id="region"
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="e.g. EMEA, AMER, APAC"
            style={{ ...inputStyle, borderColor: errors.region ? '#dc2626' : '#d1d5db' }}
          />
          {errors.region && <span style={errorStyle}>{errors.region}</span>}
        </div>

        {/* Clients */}
        <div style={fieldStyle}>
          <label htmlFor="client-input" style={labelStyle}>Affected Clients *</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="client-input"
              type="text"
              value={clientInput}
              onChange={(e) => setClientInput(e.target.value)}
              onKeyDown={handleClientKeyDown}
              placeholder="Client name, press Enter to add"
              style={{ ...inputStyle, flex: 1, borderColor: errors.clients ? '#dc2626' : '#d1d5db' }}
            />
            <button type="button" onClick={addClient} style={{ padding: '8px 14px', whiteSpace: 'nowrap' }}>
              Add
            </button>
          </div>
          {errors.clients && <span style={errorStyle}>{errors.clients}</span>}
          {clients.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {clients.map((c) => (
                <span key={c} style={{ background: '#dbeafe', color: '#1d4ed8', padding: '4px 10px', borderRadius: 12, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {c}
                  <button
                    type="button"
                    onClick={() => removeClient(c)}
                    aria-label={`Remove ${c}`}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', padding: 0, fontSize: 14, lineHeight: 1 }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {serverError && <p style={{ color: '#dc2626', marginBottom: 16 }}>{serverError}</p>}

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="submit"
            disabled={submitting}
            style={{ padding: '10px 24px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? 'Creating…' : 'Create Incident'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{ padding: '10px 24px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 4, cursor: 'pointer' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

const fieldStyle: React.CSSProperties = { marginBottom: 20 };
const labelStyle: React.CSSProperties = { display: 'block', fontWeight: 500, marginBottom: 6, fontSize: 14 };
const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 14, boxSizing: 'border-box' };
const errorStyle: React.CSSProperties = { color: '#dc2626', fontSize: 12, marginTop: 4, display: 'block' };
