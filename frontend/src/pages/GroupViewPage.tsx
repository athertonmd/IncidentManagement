import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { InternalMessage } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';
import type { AgentTasksIncident } from '../context/ApiContext.js';
import AgentWorkspaceView from '../components/AgentWorkspaceView.js';

export default function GroupViewPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { agentTasksApi, messagesApi, groupsApi } = useApis();
  const [incidents, setIncidents] = useState<AgentTasksIncident[]>([]);
  const [messagesMap, setMessagesMap] = useState<Record<string, InternalMessage[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [memberCount, setMemberCount] = useState(0);

  const loadData = useCallback(async () => {
    if (!groupId) return;
    try {
      // Get group info
      const groups = await groupsApi.list();
      const group = groups.find((g) => g.id === groupId);
      if (!group) {
        setError('Group not found');
        setLoading(false);
        return;
      }
      setGroupName(group.name);

      // Get group members
      const members = await groupsApi.listAgents(groupId);
      setMemberCount(members.length);

      // Fetch tasks for all members and merge
      const allIncidents = new Map<string, AgentTasksIncident>();
      for (const member of members) {
        const memberIncidents = await agentTasksApi.list(member.id);
        for (const entry of memberIncidents) {
          if (!allIncidents.has(entry.incident.id)) {
            allIncidents.set(entry.incident.id, { ...entry, tasks: [] });
          }
          const existing = allIncidents.get(entry.incident.id)!;
          // Add tasks that aren't already present
          for (const task of entry.tasks) {
            if (!existing.tasks.some((t) => t.id === task.id)) {
              existing.tasks.push(task);
            }
          }
        }
      }

      const merged = [...allIncidents.values()];
      setIncidents(merged);

      // Load messages for each incident filtered to this group
      const msgEntries: Record<string, InternalMessage[]> = {};
      for (const entry of merged) {
        const msgs = await messagesApi.list(entry.incident.id);
        msgEntries[entry.incident.id] = msgs.filter(
          (m) => m.recipientType === 'group' && m.recipientId === groupId,
        );
      }
      setMessagesMap(msgEntries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Group not found');
    } finally {
      setLoading(false);
    }
  }, [groupId, agentTasksApi, messagesApi, groupsApi]);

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
          <h2 style={{ margin: 0 }}>{groupName}</h2>
          <span style={{ fontSize: 13, color: '#6b7280' }}>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
        </div>
      }
      readOnly={true}
      showMessageForm={true}
      currentUserId=""
      currentUserGroupIds={groupId ? [groupId] : []}
      messagesMap={messagesMap}
      onSendMessage={handleSendMessage}
    />
  );
}
