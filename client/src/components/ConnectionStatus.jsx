function ConnectionStatus({ status }) {
  const labels = {
    connecting: 'Connecting...',
    connected: 'Backend connected',
    disconnected: 'Backend disconnected',
  };

  return (
    <div className={`connection-badge ${status}`}>
      <span className={`status-dot ${status}`} />
      {labels[status] ?? 'Unknown status'}
    </div>
  );
}

export default ConnectionStatus;