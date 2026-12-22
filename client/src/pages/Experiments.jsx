
import { useEffect, useState } from 'react';

function Experiments() {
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

  console.log(latestExperiment);

  // Load backend configuration
  async function loadConfig() {
    setIsLoading(true);
    setConfigError('');

    try {
      const response = await fetch('/api/config');
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to load configuration.');
      }

      setConfig(data.config);
    } catch (error) {
      setConfigError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  // Load previous experiments
  async function loadExperiments() {
    try {
      const response = await fetch('/api/experiments');
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to load experiment history.');
      }

      setExperiments(data.experiments);
      setHistoryError('');
    } catch (error) {
      setHistoryError(error.message);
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
      const response = await fetch('/api/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Unable to save configuration.');
      }

      setConfig(data.config);
      setConfigMessage('Configuration saved successfully.');
    } catch (error) {
      setConfigError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Execute an experiment
  async function runExperiment() {
    if (!prompt.trim()) {
      setExperimentError('Please enter an experiment prompt.');
      return;
    }

    setIsRunning(true);
    setExperimentError('');
    setLatestExperiment(null);

    try {
      const response = await fetch('/api/experiments/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          mode,
          delayMs: Number(delayMs),
          requestCount: Number(requestCount),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Experiment execution failed.');
      }

      setLatestExperiment(data.experiment);

      await loadExperiments();
    } catch (error) {
      setExperimentError(error.message);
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
      <section className="panels-section">
        <div className="panel">
          <p>Loading experiment configuration...</p>
        </div>
      </section>
    );
  }

  if (!config) {
    return (
      <section className="panels-section">
        <div className="panel">
          <h2>Configuration unavailable</h2>
          <p>{configError || 'Unable to retrieve backend settings.'}</p>
          <button type="button" onClick={loadConfig}>
            Try Again
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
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

          {configError && (
            <p role="alert" className="error-message">
              {configError}
            </p>
          )}

          {configMessage && (
            <p role="status" className="success-message">
              {configMessage}
            </p>
          )}

          <div className="testing-form">
            <h3>Resilience Strategies</h3>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  name="ENABLE_TIMEOUT"
                  checked={config.ENABLE_TIMEOUT}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
                Enable Timeout Handling
              </label>
              <p>Limit how long the API waits for the model service.</p>
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  name="ENABLE_RETRIES"
                  checked={config.ENABLE_RETRIES}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
                Enable Automatic Retries
              </label>
              <p>Retry requests when the model service returns a retryable error.</p>
            </div>

            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  name="ENABLE_CIRCUIT_BREAKER"
                  checked={config.ENABLE_CIRCUIT_BREAKER}
                  disabled={isRunning || isSaving}
                  onChange={handleConfigChange}
                />
                Enable Circuit Breaker
              </label>
              <p>Prevent repeated requests to an unhealthy model service.</p>
            </div>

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
              className="send-button"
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

          {experimentError && (
            <p role="alert" className="error-message">
              {experimentError}
            </p>
          )}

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
              className="send-button"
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
                  </tr>
                </thead>

                <tbody>
                  {latestExperiment.requests.map((request) => (
                    <tr key={request.requestNumber}>
                      <td>{request.requestNumber}</td>
                      <td>{request.statusCode}</td>
                      <td>{formatDuration(request.durationMs)}</td>
                      <td>{request.attempts}</td>
                      <td>{request.circuitState}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Previous experiment history */}
      <section className="panels-section">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Experiment History</h2>
              <p>Previously completed experiments.</p>
            </div>

            <button type="button" onClick={loadExperiments}>
              Refresh History
            </button>
          </div>

          {historyError && (
            <p role="alert" className="error-message">
              {historyError}
            </p>
          )}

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
                  </tr>
                </thead>

                <tbody>
                  {experiments.map((experiment) => (
                    <tr key={experiment.id}>
                      <td>{experiment.scenario}</td>
                      <td>{experiment.requestCount}</td>
                      <td>{experiment.metrics.successRate}%</td>
                      <td>
                        {formatDuration(
                          experiment.metrics.averageResponseTimeMs
                        )}
                      </td>
                      <td>
                        {new Date(experiment.startedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default Experiments;
