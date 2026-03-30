import type { Communication } from '@incident-manager/shared';
import type { IncidentDetail } from '../api/incidents.js';

interface Props {
  incident: IncidentDetail;
  communications: Communication[];
}

export default function CommunicationCoverageBanner({ incident, communications }: Props) {
  const coveredTravellers = new Set(
    communications
      .filter((c) => c.recipientType === 'traveller' && (c.status === 'sent' || c.status === 'acknowledged'))
      .map((c) => c.recipientId),
  ).size;

  const coveredClients = new Set(
    communications
      .filter((c) => c.recipientType === 'client' && (c.status === 'sent' || c.status === 'acknowledged'))
      .map((c) => c.recipientId),
  ).size;

  const totalTravellers = incident.travellers.length;
  const totalClients = incident.clients.length;

  const travellerPct = totalTravellers > 0 ? Math.round((coveredTravellers / totalTravellers) * 100) : 0;
  const clientPct = totalClients > 0 ? Math.round((coveredClients / totalClients) * 100) : 0;

  const allCovered = coveredTravellers >= totalTravellers && coveredClients >= totalClients;

  return (
    <div style={{
      background: allCovered ? '#d1fae5' : '#fef3c7',
      border: `1px solid ${allCovered ? '#6ee7b7' : '#fcd34d'}`,
      borderRadius: 8,
      padding: '12px 20px',
      marginBottom: 20,
      display: 'flex',
      gap: 32,
      flexWrap: 'wrap',
      alignItems: 'center',
    }}>
      <strong style={{ fontSize: 13 }}>Comms Coverage</strong>
      <span style={{ fontSize: 13 }}>
        Travellers: <strong>{coveredTravellers}/{totalTravellers}</strong>
        {totalTravellers > 0 && <span style={{ color: '#6b7280', marginLeft: 4 }}>({travellerPct}%)</span>}
      </span>
      <span style={{ fontSize: 13 }}>
        Clients: <strong>{coveredClients}/{totalClients}</strong>
        {totalClients > 0 && <span style={{ color: '#6b7280', marginLeft: 4 }}>({clientPct}%)</span>}
      </span>
      {!allCovered && (
        <span style={{ color: '#92400e', fontSize: 12, fontWeight: 500 }}>⚠ Not all affected parties have been contacted</span>
      )}
    </div>
  );
}
