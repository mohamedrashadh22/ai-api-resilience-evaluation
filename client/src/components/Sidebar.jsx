import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: '◫', end: true },
  { path: '/testing', label: 'API Testing', icon: '⚗' },
  { path: '/experiments', label: 'Experiments', icon: '⌁' },
  { path: '/results', label: 'Results', icon: '▤' },
];

function Sidebar({
  collapsed,
  mobileOpen,
  isMobile,
  connectionStatus,
  onClose,
}) {
  const effectiveCollapsed = !isMobile && collapsed;

  return (
    <>
      {isMobile && mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${
          effectiveCollapsed ? 'collapsed' : ''
        } ${mobileOpen ? 'mobile-open' : ''}`}
      >
        <div className="brand">
          <div className="brand-icon">AI</div>

          {!effectiveCollapsed && (
            <div className="brand-text">
              <h2>Resilience Lab</h2>
              <span>API Monitoring</span>
            </div>
          )}
        </div>

        <nav className="navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
              onClick={onClose}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>

              {!effectiveCollapsed && (
                <span className="nav-label">{item.label}</span>
              )}

              {effectiveCollapsed && (
                <span className="flyout-label" role="tooltip">
                  {item.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`status-dot ${connectionStatus}`} />

          {!effectiveCollapsed && (
            <span>Backend connection</span>
          )}

          {effectiveCollapsed && (
            <span className="flyout-label" role="tooltip">
              Backend connection ({connectionStatus})
            </span>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;