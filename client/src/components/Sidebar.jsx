import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: 'overview', end: true },
  { path: '/testing', label: 'API Testing', icon: 'testing' },
  { path: '/experiments', label: 'Experiments', icon: 'experiments' },
  { path: '/results', label: 'Results', icon: 'results' },
];

function NavIcon({ name }) {
  const common = {
    width: 21,
    height: 21,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  };

  const iconContent = {
    overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    testing: <><path d="M9 3h6" /><path d="M10 3v6.2L5.2 18a2 2 0 0 0 1.8 3h10a2 2 0 0 0 1.8-3L14 9.2V3" /><path d="M8 15h8" /><path d="m9.5 12 1.2 1.2L13 11" /></>,
    experiments: <><path d="M9 3h6" /><path d="M10 3v5l-5.5 9.4A2.4 2.4 0 0 0 6.6 21h10.8a2.4 2.4 0 0 0 2.1-3.6L14 8V3" /><path d="M8 15h8" /><path d="M10 18h4" /></>,
    results: <><path d="M4 19.5h16" /><path d="M7 16V10" /><path d="M12 16V5" /><path d="M17 16v-4" /><circle cx="7" cy="8" r="1" /><circle cx="12" cy="3.5" r="1" /><circle cx="17" cy="10" r="1" /></>,
  };

  return <svg {...common}>{iconContent[name]}</svg>;
}

function Sidebar({ collapsed, mobileOpen, isMobile, connectionStatus, onClose }) {
  const effectiveCollapsed = !isMobile && collapsed;

  return (
    <>
      {isMobile && mobileOpen && (
        <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={`sidebar ${effectiveCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Main navigation"
      >
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">AI</div>
          {!effectiveCollapsed && (
            <div className="brand-text">
              <h2>Resilience Lab</h2>
              <span>API Monitoring</span>
            </div>
          )}
        </div>

        <nav className="navigation" aria-label="Primary navigation">
          <span className="nav-section-label">WORKSPACE</span>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              title={effectiveCollapsed ? item.label : undefined}
              aria-label={item.label}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <span className="nav-icon"><NavIcon name={item.icon} /></span>
              {!effectiveCollapsed && <span className="nav-label">{item.label}</span>}
              {effectiveCollapsed && <span className="flyout-label" role="tooltip">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer" title={effectiveCollapsed ? `Backend connection: ${connectionStatus}` : undefined}>
          <span className={`status-dot ${connectionStatus}`} />
          {!effectiveCollapsed && <span>Backend connection</span>}
          {effectiveCollapsed && (
            <span className="flyout-label" role="tooltip">Backend connection ({connectionStatus})</span>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
