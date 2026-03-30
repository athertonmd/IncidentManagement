import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { InternalMessage } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';
import type { AgentTasksIncident } from '../context/ApiContext.js';
import AgentWorkspaceView from '../components/AgentWorkspaceView.js';

export default function AgentViewPage() {
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const { agentTasksApi, messagesApi } = useApis();
  const [incidents, setIncidents] = useState<AgentTasksIncident[]>([]);
  const [messagesMap, setMessagesMap] = useState<Record<string, InternalMessage[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!agentId) return;
    try {
      const data = await agentTasksApi.list(agentId);
      setIncidents(data);

      const msgEntries: Record<string, InternalMessage[]> = {};
      for (const entry of data) {
        const msgs = await messagesApi.list(entry.incident.id);
        msgEntries[entry.incident.id] = msgs.filter(
          (m) => m.recipientType === 'agent' && m.recipientId === agentId,
        );
      }
      setMessagesMap(msgEntries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent not found');
    } finally {
      setLoading(false);
    }
  }, [agentId, agentTasksApi, messagesApi]);

  useEffect(() => { void loadData(); }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => { void loadData(); }, 30_000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleSendMessage = async (incidentId: string, body: { recipientType: string; recipientId: string; body: string }) => {
    await messagesApi.create(incidentId, body);
    void loadData();
  };

  if (loading) return <div style={{ padding: 40 }}>Loading…</div>;
  if (error) return <div style={{ padding: 40, color: '#dc2626' }}>{error}</div>;

  return (
    <AgentWorkspaceView
      incidents={incidents}
      header={
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>← Back</button>
          <h2 style={{ margin: 0 }}>Agent Workspace: {agentId}</h2>
        </div>
      }
      readOnly={true}
      showMessageForm={true}
      currentUserId={agentId ?? ''}
      currentUserGroupIds={[]}
      messagesMap={messagesMap}
      onSendMessage={handleSendMessage}
    />
  );
}
