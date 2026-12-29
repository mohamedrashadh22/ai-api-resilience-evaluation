import { useEffect, useState } from 'react';
import { getConfig, updateConfig, getExperiments, runExperiment as executeExperiment } from '../services/api';
import PaginationControls from '../components/PaginationControls';
import DetailModal from '../components/DetailModal';
import { useOutletContext } from 'react-router-dom';

function Experiments() {
  const { addToast } = useOutletContext();
  // Configuration state
  const [config, setConfig] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [configError, setConfigError] = useState('');
  const [configMessage, setConfigMessage] = useState('');

  // Experiment input state
  const [prompt, setPrompt] = useState(
    'Evaluate the resilience of the AI model service.'
  );
  const [mode, setMode] = useState('normal');
  const [delayMs, setDelayMs] = useState(3000);
  const [requestCount, setRequestCount] = useState(10);

  // Experiment execution state
  const [isRunning, setIsRunning] = useState(false);
  const [experimentError, setExperimentError] = useState('');
  const [latestExperiment, setLatestExperiment] = useState(null);
  const [experiments, setExperiments] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [isRefreshingHistory, setIsRefreshingHistory] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [latestRequestsPage, setLatestRequestsPage] = useState(1);
  const [selectedHistoryExperiment, setSelectedHistoryExperiment] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const PAGE_SIZE = 10;

  // Keep each table limited to one page of records.
  const latestRequests = latestExperiment?.requests || [];
  const latestRequestItems = latestRequests.slice(
    (latestRequestsPage - 1) * PAGE_SIZE,
    latestRequestsPage * PAGE_SIZE
  );
  const historyPageItems = experiments.slice(
    (historyPage - 1) * PAGE_SIZE,
    historyPage * PAGE_SIZE
  );

  // Load backend configuration
  async function loadConfig() {
    setIsLoading(true);
    setConfigError('');

    try {
      const result = await getConfig();
      const data = result.body;

      if (!result.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to load configuration.');
      }

      setConfig(data.config);
    } catch (error) {
      setConfigError(error.message);
      addToast('error', 'Configuration unavailable', error.message || 'Unable to load configuration.');
    } finally {
      setIsLoading(false);
    }
  }

  // Load previous experiments
  async function loadExperiments(showNotification = false) {
    setIsRefreshingHistory(true);
    setHistoryError('');

    try {
      const result = await getExperiments();
      const data = result.body;

      if (!result.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to load experiment history.');
      }

      setExperiments(Array.isArray(data.experiments) ? data.experiments : []);
      setHistoryPage(1);
      if (showNotification) {
        addToast('success', 'History refreshed', 'Experiment history is up to date.', 3200);
      }
    } catch (error) {
      setHistoryError(error.message || 'Unable to refresh experiment history.');
      addToast('error', 'History refresh failed', error.message || 'Unable to refresh experiment history.');
    } finally {
      setIsRefreshingHistory(false);
    }
  }

  useEffect(() => {
    loadConfig();
    loadExperiments();
  }, []);

  // Update configuration locally
  function handleConfigChange(event) {
    const { name, value, type, checked } = event.target;

    setConfig((currentConfig) => ({
      ...currentConfig,
      [name]: type === 'checkbox' ? checked : Number(value),
    }));

    setConfigMessage('');
  }

  // Save configuration
  async function saveConfig() {
    setIsSaving(true);
    setConfigError('');
    setConfigMessage('');

    try {
      const result = await updateConfig(config);
      const data = result.body;

      if (!result.ok || !data?.success) {
        throw new Error(data?.error || 'Unable to save configuration.');
      }

      setConfig(data.config);
      setConfigMessage('Configuration saved successfully.');
      addToast('success', 'Configuration saved', 'Your resilience settings have been updated.');
    } catch (error) {
      setConfigError(error.message);
      addToast('error', 'Configuration not saved', error.message || 'Unable to save configuration.');
    } finally {
      setIsSaving(false);
    }
  }

  // Execute an experiment
  async function runExperiment() {
    if (!prompt.trim()) {
      setExperimentError('Please enter an experiment prompt.');
      addToast('warning', 'Prompt required', 'Enter an experiment prompt before starting the run.');
      return;
    }

    setIsRunning(true);
    setExperimentError('');
    setLatestExperiment(null);

    try {
      const result = await executeExperiment({
        prompt,
        mode,
        delayMs: Number(delayMs),
        requestCount: Number(requestCount),
      });

      const data = result.body;

      if (!result.ok || !data?.success) {
        throw new Error(
          data?.error ||
          `Experiment execution failed. (HTTP ${result.status})`
        );
      }

      setLatestExperiment(data.experiment);
      setLatestRequestsPage(1);
      addToast('success', 'Experiment completed', 'Experiment results have been recorded successfully.');

      await loadExperiments();
    } catch (error) {
      setExperimentError(error.message);
      addToast('error', 'Experiment failed', error.message || 'The experiment could not be completed.');
    } finally {
      setIsRunning(false);
    }
  }

  // Display response time
  function formatDuration(value) {
    return `${Number(value).toFixed(2)} ms`;
  }

  if (isLoading) {
    return (
      <div className="page-shell experiments-page">
        <header className="page-header">
          <div><span className="page-eyebrow">CONTROLLED EVALUATION</span><h2>Experiments</h2><p>Configure resilience settings and execute repeatable model-service experiments.</p></div>
        </header>
        <section className="panel"><p>Loading experiment configuration...</p></section>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="page-shell experiments-page">
        <header className="page-header">
          <div><span className="page-eyebrow">CONTROLLED EVALUATION</span><h2>Experiments</h2><p>Configure resilience settings and execute repeatable model-service experiments.</p></div>
        </header>
        <section className="panel">
          <h2>Configuration unavailable</h2>
          <p>{configError || 'Unable to retrieve backend settings.'}</p>
          <button type="button" className="secondary-button" onClick={loadConfig}>Try Again</button>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell experiments-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">CONTROLLED EVALUATION</span>
          <h2>Experiments</h2>
          <p>Configure resilience settings, run controlled scenarios and review recorded measurements.</p>
        </div>
        <span className="page-header-count">{experiments.length} saved experiments</span>
      </header>

      {/* Experiment configuration */}
      <section className="panels-section">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Experiment Configuration</h2>
              <p>
                Configure resilience strategies and model-service
                behaviour before running experiments.
              </p>
            </div>
          </div>

          <div className="testing-form">
            <fieldset className="strategy-fieldset">
              <legend>Resilience strategies</legend>
              <p className="fieldset-description">Choose which protections the API should apply during requests.</p>
              <div className="strategy-toggle-list">
                <label className="strategy-toggle-card" htmlFor="enableTimeout">
                  <input
                    id="enableTimeout"
                    type="checkbox"
                    name="ENABLE_TIMEOUT"
                    checked={config.ENABLE_TIMEOUT}
                    disabled={isRunning || isSaving}
                    onChange={handleConfigChange}
                  />
                  <span className="strategy-toggle-copy">
                    <strong>Timeout handling</strong>
                    <small>Limit how long the API waits for the model service.</small>
                  </span>
                  <span className="strategy-toggle-state" aria-hidden="true">Enabled</span>
                </label>

                <label className="strategy-toggle-card" htmlFor="enableRetries">
                  <input
                    id="enableRetries"
                    type="checkbox"
                    name="ENABLE_RETRIES"
                    checked={config.ENABLE_RETRIES}
                    disabled={isRunning || isSaving}
                    onChange={handleConfigChange}
                  />
                  <span className="strategy-toggle-copy">
                    <strong>Automatic retries</strong>
                    <small>Retry requests when the model service returns an eligible error.</small>
                  </span>
                  <span className="strategy-toggle-state" aria-hidden="true">Enabled</span>
                </label>

                <label className="strategy-toggle-card" htmlFor="enableCircuitBreaker">
                  <input
                    id="enableCircuitBreaker"
                    type="checkbox"
                    name="ENABLE_CIRCUIT_BREAKER"
                    checked={config.ENABLE_CIRCUIT_BREAKER}
                    disabled={isRunning || isSaving}
                    onChange={handleConfigChange}
                  />
                  <span className="strategy-toggle-copy">
                    <strong>Circuit breaker</strong>
                    <small>Temporarily block requests when the model service becomes unhealthy.</small>
                  </span>
                  <span className="strategy-toggle-state" aria-hidden="true">Enabled</span>
                </label>
              </div>
            </fieldset>

            <h3>Model-Service Parameters</h3>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="timeout">Request Timeout (ms)</label>
                <input
                  type="number"
                  id="timeout"
                  name="MODEL_SERVICE_TIMEOUT_MS"
                  min="100"
                  max="60000"
                  value={config.MODEL_SERVICE_TIMEOUT_MS}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="maxRetries">Maximum Retry Attempts</label>
                <input
                  type="number"
                  id="maxRetries"
                  name="MAX_MODEL_RETRIES"
                  min="0"
                  max="10"
                  value={config.MAX_MODEL_RETRIES}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="retryDelay">Retry Delay (ms)</label>
                <input
                  type="number"
                  id="retryDelay"
                  name="RETRY_DELAY_MS"
                  min="0"
                  max="10000"
                  value={config.RETRY_DELAY_MS}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="failureThreshold">
                  Circuit Failure Threshold
                </label>
                <input
                  type="number"
                  id="failureThreshold"
                  name="CIRCUIT_FAILURE_THRESHOLD"
                  min="1"
                  max="20"
                  value={config.CIRCUIT_FAILURE_THRESHOLD}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="resetTimeout">
                Circuit Reset Timeout (ms)
              </label>
              <input
                type="number"
                id="resetTimeout"
                name="CIRCUIT_RESET_TIMEOUT_MS"
                min="1000"
                max="120000"
                value={config.CIRCUIT_RESET_TIMEOUT_MS}
                disabled={isRunning || isSaving}
                onChange={handleConfigChange}
              />
            </div>

            <button
              type="button"
              className="button-1"
              onClick={saveConfig}
              disabled={isSaving || isRunning}
            >
              {isSaving ? 'Saving Configuration...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </section>

      {/* Experiment execution */}
      <section className="panels-section">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Run Experiment</h2>
              <p>
                Execute multiple requests under a controlled
                model-service condition.
              </p>
            </div>
          </div>

          <div className="testing-form">
            <div className="form-group">
              <label htmlFor="experimentPrompt">Experiment Prompt</label>
              <textarea
                id="experimentPrompt"
                rows="3"
                value={prompt}
                disabled={isRunning}
                onChange={(event) => setPrompt(event.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="experimentMode">Simulation Scenario</label>
                <select
                  id="experimentMode"
                  value={mode}
                  disabled={isRunning}
                  onChange={(event) => setMode(event.target.value)}
                >
                  <option value="normal">Normal Response</option>
                  <option value="error">Service Error (503)</option>
                  <option value="delay">Delayed Response</option>
                  <option value="transient">Transient Failure</option>
                  <option value="recovery">Circuit Breaker Recovery</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="requestCount">Number of Requests</label>
                <input
                  type="number"
                  id="requestCount"
                  min="1"
                  max="50"
                  value={mode === 'recovery'
                    ? Number(config.CIRCUIT_FAILURE_THRESHOLD) + 2
                    : requestCount}
                  disabled={isRunning || mode === 'recovery'}
                  onChange={(event) => setRequestCount(event.target.value)}
                />

                {mode === 'recovery' && (
                  <small>
                    Automatically calculated from the circuit failure threshold.
                  </small>
                )}
              </div>

            </div>

            {mode === 'recovery' && (
              <div className="form-group">
                <p>
                  This experiment simulates repeated failures, circuit opening,
                  blocked requests, and automatic recovery.
                </p>

                <p>
                  Enable the circuit breaker and disable retries before running
                  this experiment.
                </p>

                <p>
                  Recovery waiting time: {config.CIRCUIT_RESET_TIMEOUT_MS} ms
                </p>
              </div>
            )}

            {mode === 'delay' && (
              <div className="form-group">
                <label htmlFor="experimentDelay">Delay (ms)</label>
                <input
                  type="number"
                  id="experimentDelay"
                  min="0"
                  max="10000"
                  value={delayMs}
                  disabled={isRunning}
                  onChange={(event) => setDelayMs(event.target.value)}
                />
              </div>
            )}

            <button
              type="button"
              className="button-1"
              onClick={runExperiment}
              disabled={isRunning || !prompt.trim()}
            >
              {isRunning ? 'Running Experiment...' : 'Run Experiment'}
            </button>
          </div>
        </div>
      </section>

      {/* Latest experiment results */}
      {latestExperiment && (
        <section className="result-panel-section">
          <div className="result-panel">
            <div className="result-heading">
              <h2>Experiment Results</h2>
              <span className="result-status success">COMPLETED</span>
            </div>

            <p>
              Experiment ID: <strong>{latestExperiment.id}</strong>
            </p>

            <div className="result-metrics">
              <div className="result-metric-card">
                <span>Total Requests</span>
                <strong>{latestExperiment.metrics.totalRequests}</strong>
              </div>

              <div className="result-metric-card">
                <span>Successful Requests</span>
                <strong>{latestExperiment.metrics.successfulRequests}</strong>
              </div>

              <div className="result-metric-card">
                <span>Failed Requests</span>
                <strong>{latestExperiment.metrics.failedRequests}</strong>
              </div>

              <div className="result-metric-card">
                <span>Success Rate</span>
                <strong>{latestExperiment.metrics.successRate}%</strong>
              </div>

              <div className="result-metric-card">
                <span>Average Response Time</span>
                <strong>
                  {formatDuration(
                    latestExperiment.metrics.averageResponseTimeMs
                  )}
                </strong>
              </div>

              <div className="result-metric-card">
                <span>Total Attempts</span>
                <strong>{latestExperiment.metrics.totalAttempts}</strong>
              </div>

              <div className="result-metric-card">
                <span>Minimum Response Time</span>
                <strong>
                  {formatDuration(
                    latestExperiment.metrics.minimumResponseTimeMs
                  )}
                </strong>
              </div>

              <div className="result-metric-card">
                <span>Maximum Response Time</span>
                <strong>
                  {formatDuration(
                    latestExperiment.metrics.maximumResponseTimeMs
                  )}
                </strong>
              </div>
            </div>

            <h3>Individual Request Measurements</h3>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Status</th>
                    <th>Response Time</th>
                    <th>Attempts</th>
                    <th>Circuit State</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {latestRequestItems.map((request) => (
                    <tr key={request.requestNumber}>
                      <td>{request.requestNumber}</td>
                      <td>{request.statusCode}</td>
                      <td>{formatDuration(request.durationMs)}</td>
                      <td>{request.attempts}</td>
                      <td>{request.circuitState || '--'}</td>
                      <td><button type="button" className="table-action-button" onClick={() => setSelectedRequest(request)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls
              currentPage={latestRequestsPage}
              totalPages={Math.ceil((latestExperiment.requests?.length || 0) / PAGE_SIZE)}
              totalItems={latestExperiment.requests?.length || 0}
              pageSize={PAGE_SIZE}
              onPageChange={setLatestRequestsPage}
            />
          </div>
        </section>
      )}

      {/* Previous experiment history */}
      <section className="panels-section">
        <div className="panel">
          <div className="panel-heading history-panel-heading">
            <div>
              <h2>Experiment History</h2>
              <p>Previously completed experiments.</p>
            </div>

            <button
              type="button"
              className={`history-refresh-button${isRefreshingHistory ? ' is-refreshing' : ''}`}
              onClick={() => loadExperiments(true)}
              disabled={isRefreshingHistory}
              aria-busy={isRefreshingHistory}
              aria-label={isRefreshingHistory ? 'Refreshing experiment history' : 'Refresh experiment history'}
              title="Refresh experiment history"
            >
              <svg
                className="history-refresh-icon"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M16.25 8.25A6.5 6.5 0 0 0 4.9 5.1L3.5 6.5M3.5 6.5V3.75M3.5 6.5h2.75M3.75 11.75a6.5 6.5 0 0 0 11.35 3.15l1.4-1.4m0 0v2.75m0-2.75h-2.75"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{isRefreshingHistory ? 'Refreshing…' : 'Refresh history'}</span>
            </button>
          </div>

          {!historyError && experiments.length === 0 && (
            <p>No experiments have been recorded yet.</p>
          )}

          {experiments.length > 0 && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Requests</th>
                    <th>Success Rate</th>
                    <th>Average Response</th>
                    <th>Date</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {historyPageItems.map((experiment) => (
                    <tr key={experiment.id}>
                      <td>{experiment.scenario}</td>
                      <td>{experiment.requestCount}</td>
                      <td>{experiment.metrics?.successRate ?? 0}%</td>
                      <td>
                        {formatDuration(
                          (experiment.metrics?.averageResponseTimeMs ?? 0)
                        )}
                      </td>
                      <td>
                        {experiment.startedAt ? new Date(experiment.startedAt).toLocaleString() : '--'}
                      </td>
                      <td><button type="button" className="table-action-button" onClick={() => setSelectedHistoryExperiment(experiment)}>View details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {experiments.length > 0 && (
            <PaginationControls
              currentPage={historyPage}
              totalPages={Math.ceil(experiments.length / PAGE_SIZE)}
              totalItems={experiments.length}
              pageSize={PAGE_SIZE}
              onPageChange={setHistoryPage}
            />
          )}
        </div>
      </section>

      {selectedHistoryExperiment && (
        <DetailModal
          title="Experiment details"
          description={`${selectedHistoryExperiment.scenario || 'Experiment'} · ${selectedHistoryExperiment.startedAt ? new Date(selectedHistoryExperiment.startedAt).toLocaleString() : 'Date unavailable'}`}
          onClose={() => setSelectedHistoryExperiment(null)}
          size="large"
        >
          <div className="detail-metric-grid">
            <div><span>Total requests</span><strong>{selectedHistoryExperiment.metrics?.totalRequests ?? selectedHistoryExperiment.requestCount ?? '--'}</strong></div>
            <div><span>Success rate</span><strong>{selectedHistoryExperiment.metrics?.successRate ?? '--'}%</strong></div>
            <div><span>Failure rate</span><strong>{selectedHistoryExperiment.metrics?.failureRate ?? '--'}%</strong></div>
            <div><span>Average response</span><strong>{formatDuration(selectedHistoryExperiment.metrics?.averageResponseTimeMs ?? 0)}</strong></div>
          </div>
          <dl className="detail-definition-list">
            <div><dt>Experiment ID</dt><dd>{selectedHistoryExperiment.id}</dd></div>
            <div><dt>Prompt</dt><dd>{selectedHistoryExperiment.prompt || '--'}</dd></div>
            <div><dt>Simulation scenario</dt><dd>{selectedHistoryExperiment.scenario || '--'}</dd></div>
            <div><dt>Request count</dt><dd>{selectedHistoryExperiment.requestCount ?? '--'}</dd></div>
            <div><dt>Total attempts</dt><dd>{selectedHistoryExperiment.metrics?.totalAttempts ?? '--'}</dd></div>
            <div><dt>Minimum response</dt><dd>{formatDuration(selectedHistoryExperiment.metrics?.minimumResponseTimeMs ?? 0)}</dd></div>
            <div><dt>Maximum response</dt><dd>{formatDuration(selectedHistoryExperiment.metrics?.maximumResponseTimeMs ?? 0)}</dd></div>
          </dl>
        </DetailModal>
      )}

      {selectedRequest && (
        <DetailModal
          title={`Request #${selectedRequest.requestNumber ?? '--'} details`}
          description="Individual measurement from the latest experiment."
          onClose={() => setSelectedRequest(null)}
        >
          <dl className="detail-definition-list">
            <div><dt>HTTP status</dt><dd>{selectedRequest.statusCode ?? '--'}</dd></div>
            <div><dt>Response time</dt><dd>{formatDuration(selectedRequest.durationMs ?? 0)}</dd></div>
            <div><dt>Attempts</dt><dd>{selectedRequest.attempts ?? '--'}</dd></div>
            <div><dt>Circuit state</dt><dd>{selectedRequest.circuitState || '--'}</dd></div>
            <div><dt>Circuit before</dt><dd>{selectedRequest.circuitStateBefore || '--'}</dd></div>
            <div><dt>Circuit after</dt><dd>{selectedRequest.circuitStateAfter || '--'}</dd></div>
            <div><dt>Result</dt><dd>{selectedRequest.success ? 'Successful' : 'Failed'}</dd></div>
          </dl>
        </DetailModal>
      )}
    </div>
  );
}

export default Experiments;
