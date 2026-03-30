import React, { useState, useEffect, useCallback } from 'react';
import type { Agent } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';
import type { GroupWithCount } from '../api/groups.js';

export default function GroupLibraryPage() {
  const { groupsApi: api } = useApis();

  const [groups, setGroups] = useState<GroupWithCount[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [agents, setAgents] = useState<(Agent & { joinedAt: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New group form
  const [newGroupName, setNewGroupName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.list();
      setGroups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void loadGroups(); }, [loadGroups]);

  const loadAgents = useCallback(async (groupId: string) => {
    setAgentsLoading(true);
    try {
      const data = await api.listAgents(groupId);
      setAgents(data);
    } catch {
      setAgents([]);
    } finally {
      setAgentsLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    void loadAgents(groupId);
  };

  const handleCreateGroup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;
    setCreating(true);
    setCreateError(null);
    try {
      const group = await api.create({ name });
      setGroups((prev) => [...prev, group]);
      setNewGroupName('');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  const handleRemoveAgent = async (agentId: string) => {
    if (!selectedGroupId) return;
    try {
      await api.removeAgent(selectedGroupId, agentId);
      setAgents((prev) => prev.filter((a) => a.id !== agentId));
      // Update member count
      setGroups((prev) => prev.map((g) =>
        g.id === selectedGroupId ? { ...g, memberCount: g.memberCount - 1 } : g,
      ));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove agent');
    }
  };

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);

  return (
    <div style={{ padding: '24px', maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 24 }}>Group Library</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 24 }}>
        {/* Left: group list + create form */}
        <div>
          {/* Create group */}
          <form onSubmit={(e) => { void handleCreateGroup(e); }} style={{ marginBottom: 20 }}>
            <label htmlFor="new-group-name" style={{ display: 'block', fontWeight: 500, fontSize: 13, marginBottom: 6 }}>
              New Reusable Group
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="new-group-name"
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Group name"
                style={{ flex: 1, padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 13 }}
              />
              <button
                type="submit"
                disabled={creating || !newGroupName.trim()}
                style={{ padding: '7px 14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 }}
              >
                {creating ? '…' : 'Create'}
              </button>
            </div>
            {createError && <p style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>{createError}</p>}
          </form>

          {/* Group list */}
          {loading && <p style={{ fontSize: 13, color: '#6b7280' }}>Loading groups…</p>}
          {error && <p style={{ color: '#dc2626', fontSize: 13 }}>{error}</p>}
          {!loading && groups.length === 0 && (
            <p style={{ color: '#9ca3af', fontSize: 13 }}>No reusable groups yet.</p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {groups.map((group) => (
              <button
                key={group.id}
                onClick={() => handleSelectGroup(group.id)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  background: selectedGroupId === group.id ? '#dbeafe' : '#f9fafb',
                  border: `1px solid ${selectedGroupId === group.id ? '#93c5fd' : '#e5e7eb'}`,
                  borderRadius: 6,
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <span style={{ fontWeight: 500, fontSize: 14 }}>{group.name}</span>
                <span style={{ fontSize: 12, color: '#6b7280', background: '#e5e7eb', padding: '2px 8px', borderRadius: 10 }}>
                  {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: selected group detail */}
        <div>
          {!selectedGroup ? (
            <div style={{ color: '#9ca3af', fontSize: 14, paddingTop: 8 }}>
              Select a group to view its members.
            </div>
          ) : (
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 20 }}>
              <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>{selectedGroup.name}</h2>

              {agentsLoading ? (
                <p style={{ fontSize: 13, color: '#6b7280' }}>Loading members…</p>
              ) : agents.length === 0 ? (
                <p style={{ color: '#9ca3af', fontSize: 13 }}>No members in this group.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f3f4f6' }}>
                      <th style={thStyle}>Name</th>
                      <th style={thStyle}>Email</th>
                      <th style={thStyle}>Joined</th>
                      <th style={thStyle}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((agent) => (
                      <tr key={agent.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td style={tdStyle}>{agent.displayName}</td>
                        <td style={tdStyle}>{agent.email}</td>
                        <td style={tdStyle}>{new Date(agent.joinedAt).toLocaleDateString()}</td>
                        <td style={tdStyle}>
                          <button
                            onClick={() => { void handleRemoveAgent(agent.id); }}
                            style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 12 }}
                            aria-label={`Remove ${agent.displayName}`}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = { padding: '8px 12px', textAlign: 'left', fontWeight: 600, borderBottom: '2px solid #e5e7eb' };
const tdStyle: React.CSSProperties = { padding: '8px 12px' };
