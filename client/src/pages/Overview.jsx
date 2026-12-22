
import { useOutletContext } from 'react-router-dom';

function Overview() {
  const {
    circuitBreaker,
    connectionStatus,
    lastUpdated,
  } = useOutletContext();

  const circuitState = circuitBreaker?.state ?? 'LOADING';

  const stateClass = circuitBreaker
    ? circuitState.toLowerCase()
    : 'loading';

  function formatRecoveryTimeout(milliseconds) {
    if (milliseconds === undefined || milliseconds === null) {
      return '--';
    }

    return `${(milliseconds / 1000).toFixed(1)}s`;
  }

  return (
    <>
      <section id="overview">
        <div className="section-heading">
          <div>
            <h2>System Overview</h2>
            <p>Live resilience monitoring</p>
          </div>

          <span className="update-time">
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString()}`
              : 'Waiting for data...'}
          </span>
        </div>

        {connectionStatus === 'disconnected' && (
          <div className="error-banner">
            Unable to connect to the backend. Make sure your Express
            server is running on port 3000.
          </div>
        )}

        <div className="metrics-grid">
          <article className="metric-card">
            <span className="metric-label">Circuit Breaker</span>

            <h3 className={`metric-value metric-${stateClass}`}>
              {circuitState}
            </h3>

            <p>
              {circuitBreaker?.enabled
                ? 'Circuit breaker enabled'
                : circuitBreaker
                  ? 'Circuit breaker disabled'
                  : 'Waiting for API status'}
            </p>
          </article>

          <article className="metric-card">
            <span className="metric-label">Failure Count</span>

            <h3 className="metric-value">
              {circuitBreaker?.failureCount ?? '--'}
            </h3>

            <p>Recorded consecutive failures</p>
          </article>

          <article className="metric-card">
            <span className="metric-label">Failure Threshold</span>

            <h3 className="metric-value">
              {circuitBreaker?.failureThreshold ?? '--'}
            </h3>

            <p>Failures required to open circuit</p>
          </article>

          <article className="metric-card">
            <span className="metric-label">Recovery Timeout</span>

            <h3 className="metric-value">
              {formatRecoveryTimeout(circuitBreaker?.resetTimeoutMs)}
            </h3>

            <p>Time before recovery probe</p>
          </article>
        </div>
      </section>

      <section className="panels-section">
        <section className="panel circuit-breaker-details">
          <div className="panel-heading">
            <div>
              <h2>Circuit Breaker Details</h2>
              <p>Current state reported by the backend</p>
            </div>
          </div>

          <div className="details-row">
            <span>Current state</span>
            <strong>{circuitState}</strong>
          </div>

          <div className="details-row">
            <span>Enabled</span>
            <strong>
              {circuitBreaker
                ? circuitBreaker.enabled
                  ? 'Yes'
                  : 'No'
                : '--'}
            </strong>
          </div>

          <div className="details-row">
            <span>Recovery Probe</span>
            <strong>
              {circuitBreaker
                ? circuitBreaker.probeInProgress
                  ? 'In progress'
                  : 'Inactive'
                : '--'}
            </strong>
          </div>
        </section>
      </section>
    </>
  );
}

export default Overview;
