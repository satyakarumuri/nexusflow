import { useCallback, useEffect, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';

import {
  api,
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  setUnauthorizedHandler,
  updateStoredUser
} from './api/client';
import { useWebSocket } from './hooks/useWebSocket';
import { AuthPage } from './components/AuthPage';
import { AppShell } from './components/layout/AppShell';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { AssistantWidget } from './components/AssistantWidget';

import { DashboardOverviewPage } from './pages/DashboardOverviewPage';
import { DevicesPage } from './pages/DevicesPage';
import { LiveTelemetryPage } from './pages/LiveTelemetryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { RuleBuilderPage } from './pages/RuleBuilderPage';
import { RulesManagementPage } from './pages/RulesManagementPage';
import { AlertsPage } from './pages/AlertsPage';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { SystemHealthPage } from './pages/SystemHealthPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

function NexusFlowPlatform({ user, onUserUpdated, onLogout }) {
  const [activePage, setActivePage] = useState('overview');
  const [banner, setBanner] = useState(null);

  const [devices, setDevices] = useState([]);
  const [rules, setRules] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alertSummary, setAlertSummary] = useState({ total: 0, unread: 0, criticalOpen: 0 });
  const [activities, setActivities] = useState([]);
  const [telemetryByDevice, setTelemetryByDevice] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [stats, setStats] = useState(null);
  const [simRunning, setSimRunning] = useState(false);

  const [selectedDeviceForDetail, setSelectedDeviceForDetail] = useState(null);
  const [builderActiveRule, setBuilderActiveRule] = useState(null);
  const [latestEdgePulse, setLatestEdgePulse] = useState(null);
  const [builderDirty, setBuilderDirty] = useState(false);
  const [pendingNavPage, setPendingNavPage] = useState(null);

  const notify = useCallback((type, text) => {
    setBanner({ type, text });
    setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const refreshDevices = useCallback(async () => {
    const res = await api.listDevices();
    setDevices(res.devices || []);
    return res.devices || [];
  }, []);

  const refreshRules = useCallback(async () => {
    const res = await api.listRules();
    setRules(res.rules || []);
    return res.rules || [];
  }, []);

  const refreshAlerts = useCallback(async () => {
    const res = await api.getAlerts({ limit: 150 });
    setAlerts(res.alerts || []);
    if (res.summary) setAlertSummary(res.summary);
  }, []);

  // Hydrate initial platform state from real backend APIs
  useEffect(() => {
    async function hydrate() {
      try {
        const [devRes, rulesRes, alertsRes, actRes, statsRes, simRes, recentRes, analyticsRes] =
          await Promise.all([
            api.listDevices(),
            api.listRules(),
            api.getAlerts({ limit: 150 }),
            api.listActivities({ limit: 80 }),
            api.getStats(),
            api.getSimulatorStatus(),
            api.getRecentTelemetry('turbine-01', 60),
            api.getAnalytics({ range: 'daily', deviceId: 'all' })
          ]);

        setDevices(devRes.devices || []);
        setRules(rulesRes.rules || []);
        setAlerts(alertsRes.alerts || []);
        if (alertsRes.summary) setAlertSummary(alertsRes.summary);
        setActivities(actRes.activities || []);
        setStats(statsRes);
        setSimRunning(Boolean(simRes.running));
        setAnalytics(analyticsRes);

        if (recentRes.readings?.length) {
          setTelemetryByDevice((prev) => ({
            ...prev,
            'turbine-01': recentRes.readings
          }));
        }
      } catch (err) {
        notify('error', `Failed to load platform data: ${err.message}`);
      }
    }
    hydrate();
  }, [notify]);

  // WebSocket event handlers
  const handleTelemetry = useCallback((pt) => {
    setTelemetryByDevice((prev) => {
      const existing = prev[pt.deviceId] || [];
      const next = [...existing, pt];
      if (next.length > 120) next.shift();
      return { ...prev, [pt.deviceId]: next };
    });

    setDevices((prev) =>
      prev.map((d) =>
        d.deviceId === pt.deviceId
          ? {
              ...d,
              online: true,
              status: 'online',
              lastSeen: pt.timestamp,
              latestMetrics: pt.metrics,
              sampleCount: (d.sampleCount || 0) + 1
            }
          : d
      )
    );
  }, []);

  const handleEdgePulse = useCallback((pulse) => {
    setLatestEdgePulse(pulse);
  }, []);

  const handleAlert = useCallback(
    (alert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 150));
      setAlertSummary((prev) => ({
        total: (prev?.total || 0) + 1,
        unread: (prev?.unread || 0) + 1,
        criticalOpen:
          (prev?.criticalOpen || 0) + (alert.severity === 'critical' ? 1 : 0)
      }));

      const prefs = user?.preferences || {};
      if (prefs.alertNotifications !== false) {
        if (!prefs.criticalOnly || alert.severity === 'critical') {
          notify('error', `${alert.deviceId}: ${alert.message}`);
        }
      }
    },
    [notify, user]
  );

  const handleStats = useCallback((nextStats) => {
    setStats(nextStats);
  }, []);

  const handleActivity = useCallback((act) => {
    setActivities((prev) => [act, ...prev].slice(0, 100));
  }, []);

  const { connected: wsConnected } = useWebSocket({
    onTelemetry: handleTelemetry,
    onEdgePulse: handleEdgePulse,
    onAlert: handleAlert,
    onStats: handleStats,
    onActivity: handleActivity
  });

  const navigateTo = useCallback(
    (pageId) => {
      if (pageId === activePage) return;
      if (activePage === 'builder' && builderDirty) {
        setPendingNavPage(pageId);
        return;
      }
      setActivePage(pageId);
    },
    [activePage, builderDirty]
  );

  const handleStartSim = async () => {
    try {
      await api.startSimulator(500);
      setSimRunning(true);
      notify('success', 'Hardware telemetry simulator started.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleStopSim = async () => {
    try {
      await api.stopSimulator();
      setSimRunning(false);
      notify('info', 'Hardware simulator stopped.');
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleInjectSpike = async (deviceId = 'turbine-01', metric = 'temperature') => {
    try {
      if (!simRunning) {
        await api.startSimulator(500);
        setSimRunning(true);
      }
      const targetMetric = metric === 'vibration' ? 'vibration' : 'temperature';
      await api.injectSpike({
        deviceId,
        metric: targetMetric,
        value: targetMetric === 'vibration' ? 6.4 : 92,
        durationMs: 8000
      });
      notify('info', `Injected ${targetMetric} anomaly spike on ${deviceId} for 8s.`);
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleMarkAlertRead = async (alertId) => {
    try {
      await api.markAlertRead(alertId, true);
      await refreshAlerts();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAlertsRead();
      await refreshAlerts();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleSelectSearchResult = (item) => {
    if (item.kind === 'Device') {
      setSelectedDeviceForDetail(item.id);
      navigateTo('devices');
    } else if (item.kind === 'Rule') {
      setBuilderActiveRule(item.payload);
      navigateTo('builder');
    } else if (item.kind === 'Alert') {
      navigateTo('alerts');
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={navigateTo}
      user={user}
      onLogout={onLogout}
      wsConnected={wsConnected}
      simRunning={simRunning}
      onStartSim={handleStartSim}
      onStopSim={handleStopSim}
      devices={devices}
      rules={rules}
      alerts={alerts}
      unreadAlertsCount={alertSummary.unread || 0}
      onMarkAlertRead={handleMarkAlertRead}
      onMarkAllRead={handleMarkAllRead}
      onSelectSearchResult={handleSelectSearchResult}
    >
      {banner && (
        <div
          className="nf-banner-enter"
          style={{
            padding: '9px 20px',
            fontSize: 12,
            fontWeight: 600,
            borderBottom: '1px solid var(--border-subtle)',
            background:
              banner.type === 'error'
                ? 'rgba(225, 29, 72, 0.1)'
                : banner.type === 'success'
                ? 'rgba(5, 150, 105, 0.1)'
                : 'var(--accent-blue-soft)',
            color:
              banner.type === 'error'
                ? 'var(--accent-rose)'
                : banner.type === 'success'
                ? 'var(--accent-emerald)'
                : 'var(--accent-blue)'
          }}
        >
          {banner.text}
        </div>
      )}

      <div key={activePage} className="nf-page-enter" style={{ height: activePage === 'builder' ? '100%' : 'auto' }}>
        {activePage === 'overview' && (
        <DashboardOverviewPage
          devices={devices}
          rules={rules}
          alerts={alerts}
          alertSummary={alertSummary}
          activities={activities}
          telemetryByDevice={telemetryByDevice}
          analytics={analytics}
          stats={stats}
          wsConnected={wsConnected}
          simRunning={simRunning}
          onStartSim={handleStartSim}
          onStopSim={handleStopSim}
          onInjectSpike={() => handleInjectSpike('turbine-01', 'temperature')}
          onInspectDevice={(deviceId) => {
            setSelectedDeviceForDetail(deviceId);
            navigateTo('devices');
          }}
          onNavigate={navigateTo}
        />
      )}

      {activePage === 'devices' && (
        <DevicesPage
          devices={devices}
          onRefreshDevices={refreshDevices}
          notify={notify}
          preselectedDeviceId={selectedDeviceForDetail}
        />
      )}

      {activePage === 'telemetry' && (
        <LiveTelemetryPage
          devices={devices}
          telemetryByDevice={telemetryByDevice}
          defaultRange={user?.preferences?.defaultRange || '1h'}
          simRunning={simRunning}
          onStartSim={handleStartSim}
          onStopSim={handleStopSim}
          onInjectSpike={handleInjectSpike}
        />
      )}

      {activePage === 'analytics' && <AnalyticsPage devices={devices} notify={notify} />}

      {activePage === 'builder' && (
        <RuleBuilderPage
          rules={rules}
          devices={devices}
          activeRule={builderActiveRule}
          latestEdgePulse={latestEdgePulse}
          simRunning={simRunning}
          theme={user?.preferences?.theme || 'light'}
          onInjectSpike={handleInjectSpike}
          onRefreshRules={refreshRules}
          onDirtyChange={setBuilderDirty}
          notify={notify}
        />
      )}

      {activePage === 'rules' && (
        <RulesManagementPage
          rules={rules}
          onEditRule={(rule) => {
            setBuilderActiveRule(rule);
            navigateTo('builder');
          }}
          onNewRule={() => {
            setBuilderActiveRule({
              ruleId: null,
              name: 'New Telemetry Rule',
              description: '',
              running: false,
              graph: { nodes: [], edges: [] }
            });
            navigateTo('builder');
          }}
          onRefreshRules={refreshRules}
          notify={notify}
        />
      )}

      {activePage === 'alerts' && (
        <AlertsPage alerts={alerts} onRefreshAlerts={refreshAlerts} notify={notify} />
      )}

      {activePage === 'activities' && (
        <ActivityLogsPage liveActivities={activities} notify={notify} />
      )}

      {activePage === 'health' && <SystemHealthPage wsConnected={wsConnected} notify={notify} />}

      {activePage === 'profile' && (
        <ProfilePage user={user} onUserUpdated={onUserUpdated} notify={notify} />
      )}

      {activePage === 'settings' && (
        <SettingsPage
          user={user}
          onUserUpdated={onUserUpdated}
          onNavigate={navigateTo}
          onLogout={onLogout}
          notify={notify}
        />
      )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingNavPage)}
        title="Unsaved Changes in Rule Builder"
        message="You have unsaved changes on the rule canvas. Leave without saving?"
        confirmLabel="Leave Page"
        variant="warning"
        onConfirm={() => {
          const target = pendingNavPage;
          setPendingNavPage(null);
          setBuilderDirty(false);
          setActivePage(target);
        }}
        onCancel={() => setPendingNavPage(null)}
      />

      <AssistantWidget
        onNavigate={navigateTo}
        onLoadRuleDraft={(draft) => {
          setBuilderActiveRule(draft);
          navigateTo('builder');
          notify('info', `Loaded AI rule draft "${draft.name}". Click "Save & Turn On" to activate it.`);
        }}
        onStartSim={handleStartSim}
        onInjectSpike={handleInjectSpike}
      />
    </AppShell>
  );
}

export default function App() {
  const [user, setUser] = useState(() => (getAuthToken() ? getStoredUser() : null));
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getAuthToken()));

  // Sync theme attribute to <html> whenever user preferences change
  useEffect(() => {
    const theme = user?.preferences?.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }, [user]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setCheckingSession(false);
    });

    const token = getAuthToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    api
      .me()
      .then((res) => {
        setUser(res.user);
        updateStoredUser(res.user);
      })
      .catch(() => {
        clearAuthSession();
        setUser(null);
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  const handleUserUpdated = useCallback((nextUser) => {
    setUser(nextUser);
    updateStoredUser(nextUser);
  }, []);

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setUser(null);
    document.documentElement.setAttribute('data-theme', 'light');
  }, []);

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-app)',
          color: 'var(--text-secondary)',
          fontSize: 13,
          fontWeight: 600
        }}
      >
        Verifying NexusFlow session...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={setUser} />;
  }

  return (
    <ReactFlowProvider>
      <NexusFlowPlatform user={user} onUserUpdated={handleUserUpdated} onLogout={handleLogout} />
    </ReactFlowProvider>
  );
}
