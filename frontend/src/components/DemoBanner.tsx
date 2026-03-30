export default function DemoBanner() {
  return (
    <div style={{
      background: '#fef3c7',
      borderBottom: '2px solid #f59e0b',
      padding: '6px 16px',
      fontSize: 13,
      textAlign: 'center',
      color: '#92400e',
      fontWeight: 500,
    }}>
      Demo Mode — data is in-memory and resets on page refresh. No backend or AWS required.
    </div>
  );
}
