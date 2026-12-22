import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';

import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

import '../App.css';

function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < 768
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const [circuitBreaker, setCircuitBreaker] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [testResult, setTestResult] = useState(null);

  function handleToggleClick() {
    if (isMobile) {
      setMobileOpen((previous) => !previous);
    } else {
      setCollapsed((previous) => !previous);
    }
  }

  async function refreshCircuitBreaker() {
    try {
      const response = await fetch('/api/circuit-breaker');

      if (!response.ok) {
        throw new Error('Unable to retrieve circuit breaker status.');
      }

      const data = await response.json();

      setCircuitBreaker(data);
      setConnectionStatus('connected');
      setLastUpdated(new Date());
    } catch (error) {
      setConnectionStatus('disconnected');
      console.error('Dashboard connection error:', error);
    }
  }

  useEffect(() => {
    function handleResize() {
      const mobile = window.innerWidth < 768;

      setIsMobile(mobile);

      if (!mobile) {
        setMobileOpen(false);
      }
    }

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadCircuitBreaker() {
      try {
        const response = await fetch('/api/circuit-breaker');

        if (!response.ok) {
          throw new Error('Unable to retrieve circuit breaker status.');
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
          console.error('Dashboard connection error:', error);
        }
      }
    }

    loadCircuitBreaker();

    const interval = setInterval(loadCircuitBreaker, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="dashboard">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        isMobile={isMobile}
        connectionStatus={connectionStatus}
        onClose={() => setMobileOpen(false)}
      />

      <main className="main-content">
        <Topbar
          collapsed={collapsed}
          isMobile={isMobile}
          mobileOpen={mobileOpen}
          connectionStatus={connectionStatus}
          onToggle={handleToggleClick}
        />

        <Outlet
          context={{
            circuitBreaker,
            connectionStatus,
            lastUpdated,
            refreshCircuitBreaker,
            testResult,
            setTestResult
          }}
        />
      </main>
    </div>
  );
}

export default DashboardLayout;