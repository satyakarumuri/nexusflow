import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GitBranch,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Radio,
  ScrollText,
  Search,
  Settings,
  Square,
  User,
  Wifi,
  WifiOff,
  Workflow,
  X
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Monitor',
    items: [
      { id: 'overview', label: 'Home Overview', icon: LayoutDashboard },
      { id: 'devices', label: 'Devices', icon: Cpu },
      { id: 'telemetry', label: 'Live Data', icon: Radio },
      { id: 'analytics', label: 'Reports', icon: BarChart3 }
    ]
  },
  {
    label: 'Automate',
    items: [
      { id: 'builder', label: 'Rule Builder', icon: Workflow },
      { id: 'rules', label: 'All Rules', icon: GitBranch },
      { id: 'alerts', label: 'Alerts', icon: Bell }
    ]
  },
  {
    label: 'System',
    items: [
      { id: 'activities', label: 'Activity Log', icon: ScrollText },
      { id: 'health', label: 'System Status', icon: HeartPulse }
    ]
  }
];

const EXTRA_TITLES = {
  profile: 'My Profile',
  settings: 'Settings'
};

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function getUserInitials(name = 'Operator') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function AppShell({
  activePage,
  onNavigate,
  user,
  onLogout,
  wsConnected,
  simRunning,
  onStartSim,
  onStopSim,
  devices = [],
  rules = [],
  alerts = [],
  unreadAlertsCount = 0,
  onMarkAlertRead,
  onMarkAllRead,
  onSelectSearchResult,
  children
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const pageTitle =
    ALL_NAV_ITEMS.find((i) => i.id === activePage)?.label || EXTRA_TITLES[activePage] || 'NexusFlow';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const matchedDevices = devices
      .filter(
        (d) =>
          d.deviceId.toLowerCase().includes(q) ||
          (d.name || '').toLowerCase().includes(q) ||
          (d.location || '').toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((d) => ({
        kind: 'Device',
        id: d.deviceId,
        title: d.name || d.deviceId,
        subtitle: `${d.deviceId} • ${d.status}`,
        page: 'devices',
        payload: d
      }));

    const matchedRules = rules
      .filter(
        (r) =>
          (r.name || '').toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((r) => ({
        kind: 'Rule',
        id: r.ruleId,
        title: r.name,
        subtitle: r.running ? 'Running' : 'Stopped',
        page: 'builder',
        payload: r
      }));

    const matchedAlerts = alerts
      .filter(
        (a) =>
          (a.message || '').toLowerCase().includes(q) ||
          (a.deviceId || '').toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((a) => ({
        kind: 'Alert',
        id: a.alertId,
        title: a.deviceId,
        subtitle: a.message,
        page: 'alerts',
        payload: a
      }));

    return [...matchedDevices, ...matchedRules, ...matchedAlerts];
  }, [alerts, devices, rules, searchQuery]);

  const handleNavClick = (pageId) => {
    onNavigate(pageId);
    setMobileMenuOpen(false);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: 'var(--bg-app)' }}>
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.35)', zIndex: 40 }}
        />
      )}

      {/* Clean Left Sidebar */}
      <aside
        style={{
          width: sidebarCollapsed ? 68 : 228,
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.18s ease',
          zIndex: 45,
          ...(mobileMenuOpen
            ? { position: 'fixed', top: 0, bottom: 0, left: 0, width: 236, boxShadow: 'var(--shadow-lg)' }
            : {})
        }}
      >
        <div
          style={{
            height: 60,
            padding: sidebarCollapsed ? '0 14px' : '0 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8
          }}
        >
          <div
            onClick={() => handleNavClick('overview')}
            style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden', cursor: 'pointer' }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'var(--accent-blue)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Activity size={17} color="#ffffff" />
            </div>
            {!sidebarCollapsed && (
              <div style={{ whiteSpace: 'nowrap' }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>NexusFlow</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Smart IoT Monitor</div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              background: 'transparent',
              border: '1px solid var(--border-subtle)',
              borderRadius: 6,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', padding: '14px 10px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {NAV_GROUPS.map((group) => (
            <div key={group.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {!sidebarCollapsed && (
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--text-muted)',
                    padding: '0 10px 3px'
                  }}
                >
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                const showAlertBadge = item.id === 'alerts' && unreadAlertsCount > 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className="nf-nav-item"
                    onClick={() => handleNavClick(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: sidebarCollapsed ? 'center' : 'space-between',
                      gap: 10,
                      padding: sidebarCollapsed ? '10px' : '9px 11px',
                      borderRadius: 9,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: isActive ? 700 : 500,
                      background: isActive ? 'var(--accent-blue-soft)' : 'transparent',
                      color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Icon size={17} />
                      {!sidebarCollapsed && <span>{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && showAlertBadge && (
                      <span
                        className="mono"
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 999,
                          background: 'var(--accent-rose)',
                          color: '#ffffff'
                        }}
                      >
                        {unreadAlertsCount > 99 ? '99+' : unreadAlertsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Quick Controls + Settings */}
        <div style={{ padding: 10, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!sidebarCollapsed && (
            <div
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>Live Sensors</span>
                <span className={`nf-badge ${simRunning ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                  {simRunning && (
                    <span className="nf-eq-bars" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  )}
                  {simRunning ? 'On' : 'Off'}
                </span>
              </div>
              {!simRunning ? (
                <button type="button" className="nf-btn nf-btn-primary" style={{ width: '100%' }} onClick={onStartSim}>
                  <Play size={12} /> Start Sensors
                </button>
              ) : (
                <button type="button" className="nf-btn nf-btn-danger" style={{ width: '100%' }} onClick={onStopSim}>
                  <Square size={12} /> Stop Sensors
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            title="Settings"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: 10,
              padding: '8px 11px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: activePage === 'settings' ? 700 : 500,
              background: activePage === 'settings' ? 'var(--accent-blue-soft)' : 'transparent',
              color: activePage === 'settings' ? 'var(--accent-blue)' : 'var(--text-secondary)'
            }}
          >
            <Settings size={16} />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        <header
          style={{
            height: 60,
            flexShrink: 0,
            background: 'var(--bg-panel)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="nf-btn"
              style={{ padding: '6px 8px' }}
              title="Toggle menu"
            >
              <Menu size={16} />
            </button>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{pageTitle}</div>
          </div>

          {/* Search Bar */}
          <div style={{ position: 'relative', flex: '0 1 340px', width: '100%' }}>
            <Search
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="nf-input"
              placeholder="Find a device, rule, or alert..."
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 34, paddingRight: searchQuery ? 28 : 12, background: 'var(--bg-elevated)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 2
                }}
              >
                <X size={13} />
              </button>
            )}

            {searchFocused && searchQuery.trim() && (
              <div
                className="nf-card nf-dropdown-enter"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  zIndex: 60,
                  boxShadow: 'var(--shadow-lg)',
                  maxHeight: 320,
                  overflowY: 'auto',
                  padding: 6
                }}
              >
                {searchResults.length === 0 ? (
                  <div style={{ padding: 12, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
                    Nothing found for "{searchQuery}".
                  </div>
                ) : (
                  searchResults.map((item) => (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      onMouseDown={() => {
                        onSelectSearchResult?.(item);
                        setSearchQuery('');
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 7,
                        padding: '8px 10px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{item.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="nf-badge nf-badge-info">{item.kind}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={`nf-badge ${wsConnected ? 'nf-badge-success' : 'nf-badge-danger'}`}>
              {wsConnected ? <span className="nf-live-dot" /> : <WifiOff size={12} />}
              {wsConnected ? 'Connected' : 'Offline'}
            </span>

            {/* Notification Bell */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="nf-btn"
                onClick={() => {
                  setBellOpen((o) => !o);
                  setProfileOpen(false);
                }}
                style={{ padding: '7px 9px', position: 'relative' }}
                title="Alerts & Notifications"
              >
                <span className={unreadAlertsCount > 0 ? 'nf-bell-ring' : undefined}>
                  <Bell size={16} />
                </span>
                {unreadAlertsCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      minWidth: 17,
                      height: 17,
                      borderRadius: 999,
                      background: 'var(--accent-rose)',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px'
                    }}
                  >
                    {unreadAlertsCount > 99 ? '99+' : unreadAlertsCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div
                  className="nf-card nf-dropdown-enter"
                  style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 330, zIndex: 60, boxShadow: 'var(--shadow-lg)', overflow: 'hidden' }}
                >
                  <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>Alerts ({unreadAlertsCount} new)</span>
                    <button
                      type="button"
                      onClick={() => onMarkAllRead?.()}
                      style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  </div>

                  <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                    {alerts.length === 0 ? (
                      <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>No alerts yet.</div>
                    ) : (
                      alerts.slice(0, 6).map((alert) => (
                        <div
                          key={alert.alertId}
                          onClick={() => {
                            if (!alert.read) onMarkAlertRead?.(alert.alertId);
                            setBellOpen(false);
                            onNavigate('alerts');
                          }}
                          style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--border-subtle)',
                            cursor: 'pointer',
                            background: alert.read ? 'transparent' : 'var(--accent-blue-soft)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                            <strong>{alert.deviceId}</strong>
                            <span style={{ color: 'var(--text-muted)' }}>
                              {new Date(alert.createdAt).toLocaleTimeString([], { hour12: false })}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>{alert.message}</div>
                        </div>
                      ))
                    )}
                  </div>

                  <div style={{ padding: 8, borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      className="nf-btn"
                      style={{ width: '100%' }}
                      onClick={() => {
                        setBellOpen(false);
                        onNavigate('alerts');
                      }}
                    >
                      See All Alerts
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setBellOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 9,
                  padding: '4px 10px 4px 5px',
                  cursor: 'pointer'
                }}
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} style={{ width: 28, height: 28, borderRadius: 7, objectFit: 'cover' }} />
                ) : (
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: 'var(--accent-blue)',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {getUserInitials(user?.name)}
                  </div>
                )}
                <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{user?.name || 'Operator'}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{user?.role || 'Floor Manager'}</div>
                </div>
              </button>

              {profileOpen && (
                <div className="nf-card nf-dropdown-enter" style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 220, zIndex: 60, boxShadow: 'var(--shadow-lg)', padding: 6 }}>
                  <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{user?.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</div>
                  </div>
                  <button
                    type="button"
                    className="nf-btn"
                    style={{ width: '100%', justifyContent: 'flex-start', border: 'none', marginTop: 4 }}
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('profile');
                    }}
                  >
                    <User size={14} /> My Profile
                  </button>
                  <button
                    type="button"
                    className="nf-btn"
                    style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('settings');
                    }}
                  >
                    <Settings size={14} /> Settings
                  </button>
                  <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />
                  <button
                    type="button"
                    className="nf-btn nf-btn-danger"
                    style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>{children}</main>
      </div>
    </div>
  );
}
