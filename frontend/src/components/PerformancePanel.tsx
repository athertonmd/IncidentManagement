import React, { useState, useEffect } from 'react';
import type { AgentPerformance, GroupPerformance } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';

type SortDir = 'asc' | 'desc';

function formatTime(seconds: number): string {
  if (seconds === 0) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function sortBy<T>(arr: T[], key: keyof T, dir: SortDir): T[] {
  return [...arr].sort((a, b) => {
    const av = a[key], bv = b[key];
    if (typeof av === 'string' && typeof bv === 'string') return dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    return dir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
  });
}

export default function PerformancePanel() {
  const { metricsApi } = useApis();
  const [agents, setAgents] = useState<AgentPerformance[]>([]);
  const [groups, setGroups] = useState<GroupPerformance[]>([]);
  const [loading, setLoading] = useState(true);

  const [agentSort, setAgentSort] = useState<{ key: keyof AgentPerformance; dir: SortDir }>({ key: 'displayName', dir: 'asc' });
  const [groupSort, setGroupSort] = useState<{ key: keyof GroupPerformance; dir: SortDir }>({ key: 'groupName', dir: 'asc' });

  useEffect(() => {
    let cancelled = false;
    Promise.all([metricsApi.agentPerformance(), metricsApi.groupPerformance()])
      .then(([a, g]) => { if (!cancelled) { setAgents(a); setGroups(g); } })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [metricsApi]);

  const toggleAgentSort = (key: keyof AgentPerformance) => {
    setAgentSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };
  const toggleGroupSort = (key: keyof GroupPerformance) => {
    setGroupSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
  };

  const sortedAgents = sortBy(agents, agentSort.key, agentSort.dir);
  const sortedGroups = sortBy(groups, groupSort.key, groupSort.dir);

  const agentWarning = (a: AgentPerformance) => a.completionRate < 0.5 && a.totalAssigned > 2;
  const groupOverdue = (g: GroupPerformance) => g.overdueCount > 0;

  if (loading) return <p>Loading performance metrics…</p>;

  const thStyle: React.CSSProperties = { padding: '8px 10px', borderBottom: '2px solid #e5e7eb', fontWeight: 600, cursor: 'pointer', fontSize: 13, textAlign: 'left' };
  const tdStyle: React.CSSProperties = { padding: '8px 10px', fontSize: 13 };
  const arrow = (active: boolean, dir: SortDir) => active ? (dir === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <div style={{ marginTop: 32 }}>
      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Performance Metrics</h2>

      {/* Agent Performance Table */}
      <h3 style={{ fontSize: 15, marginBottom: 8 }}>Agent Performance</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24, fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#f3f4f6' }}>
            <th style={thStyle} onClick={() => toggleAgentSort('displayName')}>Agent{arrow(agentSort.key === 'displayName', agentSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleAgentSort('totalAssigned')}>Assigned{arrow(agentSort.key === 'totalAssigned', agentSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleAgentSort('totalCompleted')}>Completed{arrow(agentSort.key === 'totalCompleted', agentSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleAgentSort('completionRate')}>Rate{arrow(agentSort.key === 'completionRate', agentSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleAgentSort('avgCompletionTime')}>Avg Time{arrow(agentSort.key === 'avgCompletionTime', agentSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleAgentSort('overdueCount')}>Overdue{arrow(agentSort.key === 'overdueCount', agentSort.dir)}</th>
          </tr>
        </thead>
        <tbody>
          {sortedAgents.map((a) => (
            <tr key={a.agentId} style={{ borderBottom: '1px solid #e5e7eb', background: agentWarning(a) ? '#fef3c7' : undefined }}>
              <td style={tdStyle}>{a.displayName} {agentWarning(a) && <span title="Low completion rate">⚠</span>}</td>
              <td style={tdStyle}>{a.totalAssigned}</td>
              <td style={tdStyle}>{a.totalCompleted}</td>
              <td style={tdStyle}>{(a.completionRate * 100).toFixed(0)}%</td>
              <td style={tdStyle}>{formatTime(a.avgCompletionTime)}</td>
              <td style={tdStyle}>{a.overdueCount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Group Performance Table */}
      <h3 style={{ fontSize: 15, marginBottom: 8 }}>Group Performance</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#f3f4f6' }}>
            <th style={thStyle} onClick={() => toggleGroupSort('groupName')}>Group{arrow(groupSort.key === 'groupName', groupSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleGroupSort('totalAssigned')}>Assigned{arrow(groupSort.key === 'totalAssigned', groupSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleGroupSort('totalCompleted')}>Completed{arrow(groupSort.key === 'totalCompleted', groupSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleGroupSort('completionRate')}>Rate{arrow(groupSort.key === 'completionRate', groupSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleGroupSort('avgCompletionTime')}>Avg Time{arrow(groupSort.key === 'avgCompletionTime', groupSort.dir)}</th>
            <th style={thStyle} onClick={() => toggleGroupSort('overdueCount')}>Overdue{arrow(groupSort.key === 'overdueCount', groupSort.dir)}</th>
          </tr>
        </thead>
        <tbody>
          {sortedGroups.map((g) => (
            <tr key={g.groupId} style={{ borderBottom: '1px solid #e5e7eb', background: groupOverdue(g) ? '#fee2e2' : undefined }}>
              <td style={tdStyle}>{g.groupName} {groupOverdue(g) && <span title="Has overdue tasks">⚠</span>}</td>
              <td style={tdStyle}>{g.totalAssigned}</td>
              <td style={tdStyle}>{g.totalCompleted}</td>
              <td style={tdStyle}>{(g.completionRate * 100).toFixed(0)}%</td>
              <td style={tdStyle}>{formatTime(g.avgCompletionTime)}</td>
              <td style={tdStyle}>{g.overdueCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
