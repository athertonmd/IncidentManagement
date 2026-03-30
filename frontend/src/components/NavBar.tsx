import { useNavigate, useLocation } from 'react-router-dom';

const links = [
  { path: '/', label: 'Dashboard' },
  { path: '/my-tasks', label: 'My Tasks' },
  { path: '/groups', label: 'Groups' },
  { path: '/agents/u1/workspace', label: 'Agent View (Alice)' },
  { path: '/agents/u2/workspace', label: 'Agent View (Ben)' },
  { path: '/groups/g1/workspace', label: 'Group View (Air Team)' },
];

export default function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav style={{ background: '#1e293b', padding: '8px 24px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ color: '#fff', fontWeight: 700, fontSize: 14, marginRight: 12 }}>IncidentManager</span>
      {links.map((link) => {
        const active = location.pathname === link.path;
        return (
          <button
            key={link.path}
            onClick={() => navigate(link.path)}
            style={{
              background: active ? '#334155' : 'transparent',
              color: active ? '#fff' : '#94a3b8',
              border: 'none',
              padding: '6px 12px',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: active ? 600 : 400,
            }}
          >
            {link.label}
          </button>
        );
      })}
    </nav>
  );
}
