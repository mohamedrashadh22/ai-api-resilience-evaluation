import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { generateResponse } from '../services/api'; 

function Testing() {
  const {
    refreshCircuitBreaker,
    testResult,
    setTestResult,
    addToast,
  } = useOutletContext();

  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('normal');
  const [delayMs, setDelayMs] = useState(3000);
  const [isSending, setIsSending] = useState(false);

  async function sendTestRequest() {
      const startTime = performance.now();

      setIsSending(true);

      try {
          const result = await generateResponse({
              prompt,
              mode,
              delayMs: Number(delayMs)
          });

          const duration = Math.round(performance.now() - startTime);

          setTestResult({
              status: result.status,
              success: result.ok,
              duration,
              body: result.body
          });

          if (result.ok) {
              addToast('success', 'Request completed', `The model service responded successfully in ${duration} ms.`);
          } else {
              addToast('error', 'Request failed', result.body?.error || `The request returned HTTP ${result.status}.`);
          }

      } catch (error) {
          const duration = Math.round(performance.now() - startTime);

          setTestResult({
              status: "Network Error",
              success: false,
              duration,
              body: {
                  error: error.message
              }
          });
          addToast('error', 'Connection error', error.message || 'Unable to reach the API service.');

      } finally {
          setIsSending(false);
          await refreshCircuitBreaker();
      }
  }

  return (
    <>
      <section className="panels-section">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Model Service Testing</h2>
              <p>Simulate different model-service conditions</p>
            </div>
          </div>

          <div className="testing-form">
            <div className="form-group">
              <label htmlFor="prompt">Test Prompt</label>

              <textarea
                id="prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Enter a test prompt..."
                rows="3"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="mode">Simulation Mode</label>

                <select
                  id="mode"
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                >
                  <option value="normal">Normal Response</option>
                  <option value="error">Service Error (503)</option>
                  <option value="delay">Delayed Response</option>
                </select>
              </div>

              {mode === 'delay' && (
                <div className="form-group">
                  <label htmlFor="delay">
                    Delay (milliseconds)
                  </label>

                  <input
                    type="number"
                    id="delay"
                    min="1"
                    max="10000"
                    value={delayMs}
                    onChange={(event) =>
                      setDelayMs(event.target.value)
                    }
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              className="button-1"
              onClick={sendTestRequest}
              disabled={isSending || !prompt.trim()}
            >
              {isSending ? 'Sending Request...' : 'Send Test Request'}
            </button>
          </div>
        </section>
      </section>

      <section className="result-panel-section">
        {testResult && (
          <div className="result-panel">
            <div className="result-heading">
              <h3>Latest Test Result</h3>

              <span
                className={`result-status ${
                  testResult.success ? 'success' : 'failure'
                }`}
              >
                {testResult.success ? 'SUCCESS' : 'FAILED'}
              </span>
            </div>

            <div className="result-metrics">
              <div className="result-metric-card">
                <span>HTTP Status</span>
                <strong>{testResult.status}</strong>
              </div>

              <div className="result-metric-card">
                <span>Response Time</span>
                <strong>{testResult.duration} ms</strong>
              </div>

              <div className="result-metric-card response-output">
                <span>Response Body</span>

                <pre>
                  {JSON.stringify(testResult.body, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default Testing;
