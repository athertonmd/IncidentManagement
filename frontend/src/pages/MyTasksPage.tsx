import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { InternalMessage } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';
import type { AgentTasksIncident } from '../context/ApiContext.js';
import AgentWorkspaceView from '../components/AgentWorkspaceView.js';

// In demo mode the current user is u1; in real mode this would come from auth context
const CURRENT_USER_ID = 'u1';
const CURRENT_USER_GROUP_IDS = ['g1'];

export default function MyTasksPage() {
  const navigate = useNavigate();
  const { agentTasksApi, messagesApi } = useApis();
  const [incidents, setIncidents] = useState<AgentTasksIncident[]>([]);
  const [messagesMap, setMessagesMap] = useState<Record<string, InternalMessage[]>>({});
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await agentTasksApi.list(CURRENT_USER_ID);
      setIncidents(data);

      // Load messages for each incident
      const msgEntries: Record<string, InternalMessage[]> = {};
      for (const entry of data) {
        const msgs = await messagesApi.list(entry.incident.id);
        // Filter to messages for current user or their groups
        msgEntries[entry.incident.id] = msgs.filter(
          (m) =>
            (m.recipientType === 'agent' && m.recipientId === CURRENT_USER_ID) ||
            (m.recipientType === 'group' && CURRENT_USER_GROUP_IDS.includes(m.recipientId)),
        );
      }
      setMessagesMap(msgEntries);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [agentTasksApi, messagesApi]);

  useEffect(() => { void loadData(); }, [loadData]);

  // Poll for new messages every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => { void loadData(); }, 30_000);
    return () => clearInterval(interval);
  }, [loadData]);

  if (loading) return <div style={{ padding: 40 }}>Loading…</div>;

  return (
    <AgentWorkspaceView
      incidents={incidents}
      header={
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>← Dashboard</button>
          <h2 style={{ margin: 0 }}>My Tasks</h2>
        </div>
      }
      readOnly={false}
      showMessageForm={false}
      currentUserId={CURRENT_USER_ID}
      currentUserGroupIds={CURRENT_USER_GROUP_IDS}
      messagesMap={messagesMap}
      onCommunicationCreated={loadData}
    />
  );
}
