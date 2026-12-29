import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { getExperiments } from '../services/api';
import DetailModal from '../components/DetailModal';

function Overview() {
  const {
    circuitBreaker,
    connectionStatus,
    lastUpdated,
  } = useOutletContext();

  const [experiments, setExperiments] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [selectedExperiment, setSelectedExperiment] = useState(null);

  const circuitState = circuitBreaker?.state ?? 'LOADING';
  const stateClass = circuitBreaker ? circuitState.toLowerCase() : 'loading';

  const latestExperiments = useMemo(
    () => [...experiments]
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
      .slice(0, 5),
    [experiments]
  );

  const averageSuccessRate = experiments.length
    ? experiments.reduce(
        (total, experiment) => total + Number(experiment.metrics?.successRate || 0),
        0
      ) / experiments.length
    : 0;

  async function loadExperiments() {
    setHistoryLoading(true);
    setHistoryError('');

    try {
      const result = await getExperiments();

      if (!result.ok || !result.body?.success) {
        throw new Error(result.body?.error || 'Unable to load recent experiments.');
      }

      setExperiments(result.body.experiments || []);
    } catch (error) {
      setHistoryError(error.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadExperiments();
  }, []);

  function formatRecoveryTimeout(milliseconds) {
    if (milliseconds === undefined || milliseconds === null) return '--';
    return `${(milliseconds / 1000).toFixed(1)}s`;
  }

  function formatDate(value) {
    if (!value) return '--';
    return new Date(value).toLocaleString();
  }

  return (
    <div className="page-shell overview-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">SYSTEM MONITORING</span>
          <h2>System Overview</h2>
          <p>Monitor API availability, resilience status and recent experimental activity.</p>
        </div>

        <div className="page-header-meta">
          <span className={`connection-pill ${connectionStatus}`}>
            <span className="status-dot" />
            {connectionStatus === 'connected' ? 'Backend connected' : 'Backend disconnected'}
          </span>
          <span className="update-time">
            {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for status data'}
          </span>
        </div>
      </header>

      {connectionStatus === 'disconnected' && (
        <div className="error-banner" role="alert">
          Unable to connect to the backend. Check that the API service is running and reachable.
        </div>
      )}

      <section className="overview-metrics-grid" aria-label="Overview metrics">
        <article className="overview-metric-card">
          <div className="overview-metric-top">
            <span className="metric-label">Circuit breaker</span>
            <span className={`metric-indicator ${stateClass}`} />
          </div>
          <strong className={`overview-metric-value metric-${stateClass}`}>{circuitState}</strong>
          <span className="overview-metric-caption">
            {circuitBreaker?.enabled ? 'Protection is enabled' : circuitBreaker ? 'Protection is disabled' : 'Waiting for API status'}
          </span>
        </article>

        <article className="overview-metric-card">
          <span className="metric-label">Recorded experiments</span>
          <strong className="overview-metric-value">{historyLoading ? '—' : experiments.length}</strong>
          <span className="overview-metric-caption">Experiments stored in PostgreSQL</span>
        </article>

        <article className="overview-metric-card">
          <span className="metric-label">Average success rate</span>
          <strong className="overview-metric-value">{historyLoading ? '—' : `${averageSuccessRate.toFixed(1)}%`}</strong>
          <span className="overview-metric-caption">Across recorded experiments</span>
        </article>

        <article className="overview-metric-card">
          <span className="metric-label">Latest scenario</span>
          <strong className="overview-metric-value overview-metric-value-text">
            {latestExperiments[0]?.scenario || (historyLoading ? 'Loading' : 'No data')}
          </strong>
          <span className="overview-metric-caption">Most recently recorded experiment</span>
        </article>
      </section>

      <section className="overview-panels-grid">
        <article className="overview-info-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">PROTECTION STATUS</span>
              <h3>Circuit Breaker Details</h3>
              <p>Live state reported by the API.</p>
            </div>
            <span className={`circuit-badge ${stateClass}`}>{circuitState}</span>
          </div>

          <dl className="overview-detail-list">
            <div><dt>Protection enabled</dt><dd>{circuitBreaker ? (circuitBreaker.enabled ? 'Yes' : 'No') : '--'}</dd></div>
            <div><dt>Consecutive failures</dt><dd>{circuitBreaker?.failureCount ?? '--'}</dd></div>
            <div><dt>Failure threshold</dt><dd>{circuitBreaker?.failureThreshold ?? '--'}</dd></div>
            <div><dt>Recovery timeout</dt><dd>{formatRecoveryTimeout(circuitBreaker?.resetTimeoutMs)}</dd></div>
            <div><dt>Recovery probe</dt><dd>{circuitBreaker ? (circuitBreaker.probeInProgress ? 'In progress' : 'Inactive') : '--'}</dd></div>
          </dl>
        </article>

        <article className="overview-info-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">SERVICE STATUS</span>
              <h3>API Connection</h3>
              <p>Current application connectivity.</p>
            </div>
            <span className={`connection-status-label ${connectionStatus}`}>
              {connectionStatus === 'connected' ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="service-status-block">
            <span className={`service-status-icon ${connectionStatus}`} aria-hidden="true">
              {connectionStatus === 'connected' ? '✓' : '!'}
            </span>
            <div>
              <strong>{connectionStatus === 'connected' ? 'API is responding' : 'API is unavailable'}</strong>
              <p>
                {connectionStatus === 'connected'
                  ? 'The dashboard is receiving status updates from the backend.'
                  : 'Check the API process, Kubernetes pod and network connection.'}
              </p>
            </div>
          </div>

          <dl className="overview-detail-list compact">
            <div><dt>API endpoint</dt><dd>/api</dd></div>
            <div><dt>Last status update</dt><dd>{lastUpdated ? lastUpdated.toLocaleTimeString() : '--'}</dd></div>
            <div><dt>Experiment storage</dt><dd>PostgreSQL</dd></div>
          </dl>

          <Link className="panel-text-link" to="/testing">Open API testing <span aria-hidden="true">→</span></Link>
        </article>

        <article className="overview-info-panel overview-activity-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">RECENT ACTIVITY</span>
              <h3>Latest 5 Experiments</h3>
              <p>Your most recently recorded experiment runs.</p>
            </div>
            <div className="panel-heading-actions">
              <button type="button" className="text-button" onClick={loadExperiments} disabled={historyLoading}>
                {historyLoading ? 'Refreshing…' : 'Refresh'}
              </button>
              <Link className="panel-text-link" to="/experiments">View all <span aria-hidden="true">→</span></Link>
            </div>
          </div>

          {historyError ? (
            <p className="inline-error" role="alert">{historyError}</p>
          ) : historyLoading ? (
            <p className="empty-state compact-empty">Loading recent experiment activity…</p>
          ) : latestExperiments.length === 0 ? (
            <div className="empty-state compact-empty">
              <strong>No experiments recorded yet</strong>
              <p>Run your first controlled experiment to see activity here.</p>
              <Link className="panel-text-link" to="/experiments">Configure an experiment <span aria-hidden="true">→</span></Link>
            </div>
          ) : (
            <div className="table-scroll overview-table-scroll">
              <table className="data-table overview-activity-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Requests</th>
                    <th>Success rate</th>
                    <th>Avg. response</th>
                    <th>Started</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {latestExperiments.map((experiment) => (
                    <tr key={experiment.id}>
                      <td><span className="scenario-label">{experiment.scenario}</span></td>
                      <td>{experiment.metrics?.totalRequests ?? experiment.requestCount ?? '--'}</td>
                      <td>{Number(experiment.metrics?.successRate ?? 0).toFixed(1)}%</td>
                      <td>{Number(experiment.metrics?.averageResponseTimeMs ?? 0).toFixed(2)} ms</td>
                      <td>{formatDate(experiment.startedAt)}</td>
                      <td><button type="button" className="table-action-button" onClick={() => setSelectedExperiment(experiment)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      {selectedExperiment && (
        <DetailModal
          title="Recent experiment"
          description={`${selectedExperiment.scenario || 'Experiment'} · ${formatDate(selectedExperiment.startedAt)}`}
          onClose={() => setSelectedExperiment(null)}
        >
          <div className="detail-metric-grid">
            <div><span>Total requests</span><strong>{selectedExperiment.metrics?.totalRequests ?? selectedExperiment.requestCount ?? '--'}</strong></div>
            <div><span>Success rate</span><strong>{selectedExperiment.metrics?.successRate ?? '--'}%</strong></div>
            <div><span>Failure rate</span><strong>{selectedExperiment.metrics?.failureRate ?? '--'}%</strong></div>
            <div><span>Average response</span><strong>{Number(selectedExperiment.metrics?.averageResponseTimeMs ?? 0).toFixed(2)} ms</strong></div>
          </div>
          <dl className="detail-definition-list">
            <div><dt>Experiment ID</dt><dd>{selectedExperiment.id}</dd></div>
            <div><dt>Scenario</dt><dd>{selectedExperiment.scenario || '--'}</dd></div>
            <div><dt>Prompt</dt><dd>{selectedExperiment.prompt || '--'}</dd></div>
            <div><dt>Total attempts</dt><dd>{selectedExperiment.metrics?.totalAttempts ?? '--'}</dd></div>
            <div><dt>Started</dt><dd>{formatDate(selectedExperiment.startedAt)}</dd></div>
          </dl>
        </DetailModal>
      )}
    </div>
  );
}

export default Overview;
