import React, { useState, useEffect, useRef } from 'react';
import type { AgentWorkload, GroupWorkload } from '@incident-manager/shared';
import { useApis } from '../context/ApiContext.js';

interface AssignmentPickerProps {
  value?: { type: 'agent' | 'group'; id: string } | null;
  onSelect: (selection: { type: 'agent' | 'group'; id: string; displayName: string }) => void;
  placeholder?: string;
}

type PickerOption = {
  type: 'agent' | 'group';
  id: string;
  displayName: string;
  activeTasks: number;
};

export default function AssignmentPicker({ value, onSelect, placeholder = 'Search agents or groups…' }: AssignmentPickerProps) {
  const { metricsApi } = useApis();
  const [agents, setAgents] = useState<AgentWorkload[]>([]);
  const [groups, setGroups] = useState<GroupWorkload[]>([]);
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      metricsApi.agentWorkload().catch((err) => { console.error('Failed to fetch agent workload', err); return [] as AgentWorkload[]; }),
      metricsApi.groupWorkload().catch((err) => { console.error('Failed to fetch group workload', err); return [] as GroupWorkload[]; }),
    ]).then(([a, g]) => {
      if (!cancelled) { setAgents(a); setGroups(g); }
    });
    return () => { cancelled = true; };
  }, [metricsApi]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const allOptions: PickerOption[] = [
    ...agents.map((a) => ({ type: 'agent' as const, id: a.agentId, displayName: a.displayName, activeTasks: a.activeTasks })),
    ...groups.map((g) => ({ type: 'group' as const, id: g.groupId, displayName: g.groupName, activeTasks: g.activeTasks })),
  ].sort((a, b) => a.activeTasks - b.activeTasks);

  const filtered = filter
    ? allOptions.filter((o) => o.displayName.toLowerCase().includes(filter.toLowerCase()))
    : allOptions;

  const handleSelect = (opt: PickerOption) => {
    onSelect({ type: opt.type, id: opt.id, displayName: opt.displayName });
    setFilter('');
    setOpen(false);
  };

  const isHighWorkload = (opt: PickerOption) =>
    (opt.type === 'agent' && opt.activeTasks >= 5) || (opt.type === 'group' && opt.activeTasks >= 10);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <input
        type="text"
        value={filter}
        onChange={(e) => { setFilter(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        style={{ width: '100%', padding: '6px 8px', boxSizing: 'border-box' }}
        aria-label="Assignment picker"
      />
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10,
          background: '#fff', border: '1px solid #e5e7eb', borderRadius: 4,
          maxHeight: 240, overflowY: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '8px 12px', color: '#6b7280', fontSize: 13 }}>No results found</div>
          ) : (
            filtered.map((opt) => {
              const icon = opt.type === 'agent' ? '👤' : '👥';
              const selected = value && value.type === opt.type && value.id === opt.id;
              return (
                <div
                  key={`${opt.type}-${opt.id}`}
                  onClick={() => handleSelect(opt)}
                  style={{
                    padding: '6px 12px', cursor: 'pointer', fontSize: 13,
                    background: selected ? '#eff6ff' : undefined,
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f3f4f6')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = selected ? '#eff6ff' : '')}
                >
                  <span>{icon} {opt.displayName}</span>
                  <span style={{ color: isHighWorkload(opt) ? '#dc2626' : '#6b7280', fontSize: 12 }}>
                    {isHighWorkload(opt) && '⚠ '}{opt.activeTasks} tasks
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
