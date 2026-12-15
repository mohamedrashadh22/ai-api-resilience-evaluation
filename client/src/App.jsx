import { useState } from 'react'
import './App.css'
import { useEffect } from 'react';

const NAV_ITEMS = [
  { id: "overview", label: "Overview", href: "#overview", icon: "/icons/overview.png" },
  { id: "testing", label: "Testing", href: "#testing", icon: "/icons/test_tube.png" },
  { id: "results", label: "Results", href: "#results", icon: "/icons/pass_fail.png" },
];

function App() {
  const [circuitBreaker, setCircuitBreaker] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('normal');
  const [delayMs, setDelayMs] = useState(3000);
  const [isSending, setIsSending] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return NAV_ITEMS.some((item) => item.id === hash) ? hash : "overview";
  });


  useEffect(() => {

    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) {
        setMobileOpen(false);
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (NAV_ITEMS.some((item) => item.id === hash)) {
        setActiveTab(hash);
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("hashchange", handleHashChange);
    }

  });

  const handleToggleClick = () => {
    if (window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  }

  const handleNavClick = (id) => {
    setActiveTab(id);
    setMobileOpen(false);

  }

  const effectiveCollapsed = !isMobile && collapsed;

  async function refreshCircuitBreaker() {

    try {

      const response = await fetch("/api/circuit-breaker");

      if (!response.ok) {
        throw new Error("Unable to retrieve circuit breaker status.");
      }

      const data = await response.json();

      setCircuitBreaker(data);
      setConnectionStatus('connected');
      setLastUpdated(new Date());
    } catch (error) {
      setConnectionStatus('disconnected');
      console.error("Dashboard connection error: ", error);
    }

  }

  async function sendTestRequest() {

    if (!prompt.trim()) {
      return;
    }

    setIsSending(true);
    setTestResult(null);

    const startTime = performance.now();

    try {

      const response = await fetch("/api/generate", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt,
          mode,
          delayMs: Number(delayMs)
        })
      });

      const responseText = await response.text();

      let responseBody;

      try {
        responseBody = JSON.parse(responseText);
      } catch {
        responseBody = responseText;
      }

      const duration = Math.round(performance.now() - startTime);

      setTestResult({
        status: response.status,
        success: response.ok,
        duration,
        body: responseBody
      });
    } catch (error) {
      setTestResult({
        status: 'Network Error',
        success: false,
        duration: Math.round(performance.now() - startTime),
        body: {
          error: error.message
        }
      });
    } finally {
      setIsSending(false);
      refreshCircuitBreaker();
    }

  }

  useEffect(() => {

    let isMounted = true;

    async function loadCircuitBreaker() {

      try {

        const response = await fetch("/api/circuit-breaker");

        if (!response.ok) {
          throw new Error("Unable to retrieve circuit breaker status.");
        }

        const data = await response.json();

        if (isMounted) {
          setCircuitBreaker(data);
          setConnectionStatus('connected');
          setLastUpdated(new Date());
        }
      } catch (error) {
        if (isMounted) {
          setConnectionStatus('disconnected');
          console.error("Dashboard connection error: ", error);
        }
      }

    }

    loadCircuitBreaker();

    const interval = setInterval(loadCircuitBreaker, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    }
  }, []);

  const circuitState = circuitBreaker?.state ?? 'LOADING';

  const stateClass = circuitBreaker ? circuitState.toLowerCase() : 'loading';

  function formatRecoveryTimeout(milliseconds) {

    if (milliseconds === undefined || milliseconds === null) {
      return '--';
    }

    return `${(milliseconds / 1000).toFixed(1)}s`;

  }

  return (

    <div className="dashboard">

      {isMobile && mobileOpen && (
        <div className="side-backdrop" onClick={() => setMobileOpen(false)} aria-hidden='true'/>
      )}

      <aside className={`sidebar ${effectiveCollapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>

        <div className="brand">
          <div className="brand-icon">AI</div>

          {!effectiveCollapsed && (
            <div>
              <h2>Resilience Lab</h2>
              <span>API Monitoring</span>
            </div>
          )}

          {isMobile && (
            <button type='button' className='mobile-menu-button' aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileOpen} onClick={() => setMobileOpen(false)}>
              <span />
              <span />
              <span />
            </button>
          )}

        </div>

        <nav className='navigation'>

          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={item.href} className={`nav-link ${activeTab === item.id ? "active" : ""}`} aria-current={activeTab === item.id ? "page" : undefined} onClick={() => handleNavClick(item.id)}>
              <img src={item.icon} className='nav-icon' aria-hidden="true" alt="" />
              {!effectiveCollapsed && <span className='nav-label'>{item.label}</span>}
              {effectiveCollapsed && (
                <span className='flyout-label' role='tooltip'>{item.label}</span>
              )}
            </a>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`status-dot ${connectionStatus}`} />
          {!effectiveCollapsed && <span>Backend connection</span>}
          {effectiveCollapsed && (
            <span className="flyout-label" role="tooltip">
              Backend connection ({connectionStatus})
            </span>
          )}
        </div>

      </aside>

      <main className="main-content">

        <header className="top-bar">

          <div className="top-bar-left">
            <button type='button' className='top-bar-menu-btn' aria-label={isMobile ? mobileOpen ? 'Close navigation menu' : 'Open navigation menu' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={isMobile ? mobileOpen : !collapsed} onClick={handleToggleClick}>
              <span />
              <span />
              <span />
            </button>

            <div>
              <h1>Resilience Dashboard</h1>
              <p>Monitor and evaluate AI-Powered API reliability.</p>
            </div>
          </div>

          <div className={`connection-badge ${connectionStatus}`}>
            <span className={`status-dot ${connectionStatus}`} />

            {connectionStatus === 'connected' && 'Backend connected'}
            {connectionStatus === 'connecting' && 'Connecting...'}
            {connectionStatus === 'disconnected' && 'Backend disconnected'}
          </div>

        </header>

        <section id="overview">

          <div className="section-heading">

            <div>
              <h2>System Overview</h2>
              <p>Live resilience monitoring</p>
            </div>

            <span className="update-time">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for data...'}
            </span>

          </div>

          {connectionStatus === 'disconnected' && (
            <div className="error-banner">
              Unable to connect to the backend. Make sure your Express server is running on port 3000.
            </div>
          )}

          <div className="metrics-grid">

            <article className='metric-card'>
              <span className="metric-label">Circuit Breaker</span>
              <h3 className={`metric-value metric-${stateClass}`}>{circuitState}</h3>

              <p>
                {circuitBreaker?.enabled ? 'Circuit breaker enabled' : circuitBreaker ? 'Circuit breaker disabled' : 'Waiting for API status'}
              </p>
            </article>

            <article className='metric-card'>
              <span className="metric-label">Failure Count</span>
              <h3 className='metric-value'>{circuitBreaker?.failureCount ?? '--'}</h3>

              <p>
                Recorded consecutive failures
              </p>
            </article>

            <article className='metric-card'>
              <span className="metric-label">Failure Threshold</span>
              <h3 className='metric-value'>{circuitBreaker?.failureThreshold ?? '--'}</h3>

              <p>
                Failure required to open circuit
              </p>
            </article>

            <article className='metric-card'>
              <span className="metric-label">Recovery Timeout</span>
              <h3 className='metric-value'>{formatRecoveryTimeout(circuitBreaker?.resetTimeoutMs)}</h3>

              <p>
                Time before recovery probe
              </p>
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
              <strong>{circuitBreaker ? circuitBreaker.enabled ? 'Yes' : 'No' : '--'}</strong>
            </div>

            <div className="details-row">
              <span>Recovery Probe</span>
              <strong>{circuitBreaker ? circuitBreaker.probeInProgress ? 'In progress' : 'Inactive' : '--'}</strong>
            </div>

          </section>

          <section id="testing" className='panel'>
            <div className="panel-heading">
              <div>
                <h2>Model Service Testing</h2>
                <p>Simulate different model-service conditions</p>
              </div>
            </div>

            <div className="testing-form">

              <div className="form-group">
                <label htmlFor="prompt">Test Prompt</label>

                <textarea value={prompt} id="prompt" onChange={(event) => setPrompt(event.target.value)} placeholder='Enter a test prompt...' rows="3"></textarea>
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label htmlFor="mode">Simulation Mode</label>

                  <select id="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
                    <option value="normal">Normal Response</option>
                    <option value="error">Service Error (503)</option>
                    <option value="delay">Delayed Response</option>
                  </select>
                </div>

                {mode === 'delay' && (
                  <div className="form-group">
                    <label htmlFor="delay">Delay (milliseconds)</label>
                    <input type="number" id="delay" min="0" value={delayMs} onChange={(event) => setDelayMs(event.target.value)} />
                  </div>
                )}

              </div>

              <button className='send-button' onClick={sendTestRequest} disabled={isSending || !prompt.trim()}>{isSending ? 'Sending Request...' : 'Send Test Request'}</button>

            </div>

          </section>

        </section>

        <section className="result-panel-section">

          {testResult && (

            <div className="result-panel">

              <div className="result-heading">
                <h3>Latest Test Result</h3>

                <span className={`result-status ${testResult.success ? 'success' : 'failure'}`}>
                  {testResult.success ? 'SUCCESS' : 'FAILED'}
                </span>
              </div>

              <div className="result-metrics">

                <div className='result-metric-card'>
                  <span>HTTP Status</span>
                  <strong>{testResult.status}</strong>
                </div>

                <div className='result-metric-card'>
                  <span>Response Time</span>
                  <strong>{testResult.duration} ms</strong>
                </div>

                <div className='result-metric-card response-output'>
                  <span>Response Body</span>
                  <pre>
                    {JSON.stringify(testResult.body, null, 2)}
                  </pre>
                </div>

              </div>

            </div>

          )}

        </section>

      </main>

    </div>
    
  )
}

export default App