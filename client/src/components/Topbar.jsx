import ConnectionStatus from './ConnectionStatus';

function Topbar({
  collapsed,
  isMobile,
  mobileOpen,
  connectionStatus,
  onToggle,
}) {
  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          className="top-bar-menu-btn"
          aria-label={
            isMobile
              ? mobileOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
              : collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
          }
          aria-expanded={isMobile ? mobileOpen : !collapsed}
          onClick={onToggle}
        >
          <span />
          <span />
          <span />
        </button>

        <div>
          <h1>Resilience Dashboard</h1>
          <p>Monitor and evaluate AI-Powered API reliability.</p>
        </div>
      </div>

      <ConnectionStatus status={connectionStatus} />
    </header>
  );
}

export default Topbar;