import { useState } from 'react';
import { Activity, Eye, EyeOff, Lock, Mail, ShieldCheck, User, Workflow, Database, BellRing } from 'lucide-react';
import { api, setAuthSession } from '../api/client';

const ROLES = ['Floor Manager', 'Plant Engineer', 'Operations Lead', 'Maintenance Tech'];

export function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [role, setRole] = useState('Floor Manager');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.signup({ name, email, password, role });

      setAuthSession(res.token, res.user);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        background: 'linear-gradient(135deg, #f1f5f9 0%, #e0f2fe 50%, #f8fafc 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
    >
      <div
        className="nf-modal-enter"
        style={{
          width: 'min(960px, 100%)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          background: 'var(--bg-panel)',
          border: '1px solid var(--border-strong)',
          borderBottom: '4px solid var(--border-strong)',
          borderRadius: 18,
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        {/* Left Info Panel */}
        <div
          style={{
            padding: 36,
            background: 'linear-gradient(160deg, #0f172a 0%, #0e7490 100%)',
            color: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 28
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #22d3ee, #6366f1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Activity size={20} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.02em' }}>NexusFlow</div>
                <div style={{ fontSize: 11, color: '#bae6fd' }}>Visual IoT Telemetry &amp; Rule Engine</div>
              </div>
            </div>

            <h1 style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.25, margin: '28px 0 12px' }}>
              No-Code Real-Time Stream Rules for Factory Operations
            </h1>
            <p style={{ fontSize: 13, lineHeight: 1.6, color: '#cbd5e1', margin: 0 }}>
              Wire sensor streams, moving average filters, and threshold triggers visually—then compile them directly
              into concurrent RxJS pipelines backed by MongoDB Time-Series storage.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <FeatureRow
              icon={Workflow}
              title="Visual Graph Builder"
              desc="Drag-and-drop React Flow canvas with live glowing wires"
            />
            <FeatureRow
              icon={Database}
              title="MongoDB 5.0+ Time-Series"
              desc="High-throughput buffered ingestion for 5,000+ writes/sec"
            />
            <FeatureRow
              icon={BellRing}
              title="Instant SMS & Webhook Alerts"
              desc="Real-time WebSocket anomaly feeds & outbound webhooks"
            />
          </div>
        </div>

        {/* Right Form Panel */}
        <div style={{ padding: 36, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {/* Mode Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              padding: 4,
              marginBottom: 24
            }}
          >
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                border: 'none',
                borderRadius: 7,
                padding: '9px 12px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                background: mode === 'login' ? 'var(--bg-panel)' : 'transparent',
                color: mode === 'login' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                boxShadow: mode === 'login' ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none'
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              style={{
                border: 'none',
                borderRadius: 7,
                padding: '9px 12px',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                background: mode === 'signup' ? 'var(--bg-panel)' : 'transparent',
                color: mode === 'signup' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                boxShadow: mode === 'signup' ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none'
              }}
            >
              Create Account
            </button>
          </div>

          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
              {mode === 'login' ? 'Welcome back' : 'Create your operator account'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              {mode === 'login'
                ? 'Sign in to access your telemetry canvas and live rule pipelines.'
                : 'Register to build, deploy, and monitor real-time IoT pipelines.'}
            </p>
          </div>

          {error && (
            <div
              style={{
                marginBottom: 16,
                padding: '10px 12px',
                borderRadius: 8,
                background: '#fff1f2',
                border: '1px solid #fda4af',
                color: '#be123c',
                fontSize: 12,
                fontWeight: 500
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <>
                <div className="nf-field">
                  <label>Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <User
                      size={14}
                      color="var(--text-muted)"
                      style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sarthak Jain"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8 }}
                    />
                  </div>
                </div>

                <div className="nf-field">
                  <label>Role</label>
                  <div style={{ position: 'relative' }}>
                    <ShieldCheck
                      size={14}
                      color="var(--text-muted)"
                      style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                    />
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8 }}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="nf-field">
              <label>Work Email</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={14}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="email"
                  required
                  placeholder="manager@factory.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8 }}
                />
              </div>
            </div>

            <div className="nf-field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={14}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: 32, paddingRight: 34, paddingTop: 8, paddingBottom: 8 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'flex'
                  }}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="nf-field">
                <label>Confirm Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={14}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8 }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="nf-btn nf-btn-primary"
              style={{
                justifyContent: 'center',
                padding: '10px 14px',
                fontSize: 13,
                marginTop: 6
              }}
            >
              {loading
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? 'Sign In to NexusFlow'
                : 'Create Account'}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
            {mode === 'login' ? (
              <>
                New to NexusFlow?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-cyan)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent-cyan)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Sign in instead
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ icon: Icon, title, desc }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 7,
          background: 'rgba(34, 211, 238, 0.16)',
          border: '1px solid rgba(103, 232, 249, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        <Icon size={14} color="#67e8f9" />
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>{desc}</div>
      </div>
    </div>
  );
}
