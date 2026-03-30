import React, { useState, useEffect, useCallback } from 'react';
import type { IncidentSource } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';

interface Props {
  incidentId: string;
}

export default function DataSourcesPanel({ incidentId }: Props) {
  const { sourcesApi } = useApis();
  const [sources, setSources] = useState<IncidentSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSources = useCallback(async () => {
    try {
      const data = await sourcesApi.list(incidentId);
      setSources(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [incidentId, sourcesApi]);

  useEffect(() => { void loadSources(); }, [loadSources]);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!sourceName.trim() || !sourceUrl.trim() || !aiSummary.trim()) {
      setFormError('All fields are required');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await sourcesApi.create(incidentId, {
        sourceName: sourceName.trim(),
        sourceUrl: sourceUrl.trim(),
        aiSummary: aiSummary.trim(),
      });
      setSources((prev) => [created, ...prev]);
      setSourceName('');
      setSourceUrl('');
      setAiSummary('');
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add source');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sourceId: string) => {
    try {
      await sourcesApi.remove(incidentId, sourceId);
      setSources((prev) => prev.filter((s) => s.id !== sourceId));
    } catch { /* ignore */ }
  };

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 15 }}>Data Sources ({sources.length})</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{ padding: '4px 12px', fontSize: 13, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
        >
          {showForm ? 'Cancel' : '+ Add Source'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={(e) => { void handleAdd(e); }} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, marginBottom: 16 }}>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="src-name" style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Source Provider</label>
            <input id="src-name" type="text" value={sourceName} onChange={(e) => setSourceName(e.target.value)} placeholder="e.g. Riskline, BBC News, X" style={inputStyle} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="src-url" style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Source URL</label>
            <input id="src-url" type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." style={inputStyle} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label htmlFor="src-summary" style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 4 }}>AI Summary</label>
            <textarea id="src-summary" value={aiSummary} onChange={(e) => setAiSummary(e.target.value)} placeholder="AI-generated summary of the source content..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
          </div>
          {formError && <p style={{ color: '#dc2626', fontSize: 12, marginBottom: 8 }}>{formError}</p>}
          <button type="submit" disabled={submitting} style={{ padding: '6px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}>
            {submitting ? 'Adding…' : 'Add Source'}
          </button>
        </form>
      )}

      {loading && <p style={{ color: '#6b7280', fontSize: 13 }}>Loading sources…</p>}

      {!loading && sources.length === 0 && !showForm && (
        <p style={{ color: '#9ca3af', fontSize: 13, fontStyle: 'italic' }}>No data sources yet.</p>
      )}

      {sources.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sources.map((source) => (
            <div key={source.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{source.sourceName}</span>
                  <a
                    href={source.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#2563eb', fontSize: 12, textDecoration: 'none' }}
                    aria-label={`View original source from ${source.sourceName}`}
                  >
                    View original ↗
                  </a>
                </div>
                <button
                  onClick={() => { void handleDelete(source.id); }}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 12 }}
                  aria-label={`Remove source ${source.sourceName}`}
                >
                  Remove
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.5 }}>{source.aiSummary}</p>
              <div style={{ marginTop: 8, fontSize: 11, color: '#9ca3af' }}>
                Added {new Date(source.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = { width: '100%', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 13, boxSizing: 'border-box' };
