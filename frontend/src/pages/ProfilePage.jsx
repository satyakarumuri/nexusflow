import { useState } from 'react';
import { Lock, Save, User } from 'lucide-react';
import { api } from '../api/client';

const ROLES = ['Floor Manager', 'Plant Engineer', 'Operations Lead', 'Maintenance Tech'];

function getInitials(name = 'User') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function ProfilePage({ user, onUserUpdated, notify }) {
  const [profile, setProfile] = useState({
    name: user?.name || '',
    role: user?.role || 'Floor Manager',
    phone: user?.phone || '',
    company: user?.company || '',
    avatarUrl: user?.avatarUrl || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile(profile);
      onUserUpdated?.(res.user);
      notify?.('success', 'Profile information updated.');
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      notify?.('error', 'New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify?.('success', 'Account password changed successfully.');
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1120, margin: '0 auto' }}>
      {/* Account Summary Header */}
      <div className="nf-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            style={{ width: 68, height: 68, borderRadius: 14, objectFit: 'cover', border: '2px solid var(--border-strong)' }}
          />
        ) : (
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 14,
              background: 'var(--accent-blue)',
              color: '#fff',
              fontSize: 22,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {getInitials(profile.name)}
          </div>
        )}

        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{user?.name}</h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {user?.role} {user?.company ? `• ${user.company}` : ''}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            {user?.email} • Member since{' '}
            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '--'}
          </div>
        </div>
      </div>

      <div className="nf-grid-2">
        {/* Personal Details Form */}
        <div className="nf-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <User size={16} color="var(--accent-blue)" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Personal Information</h3>
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="nf-field">
              <label>Full Name</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="nf-field">
              <label>Email Address</label>
              <input type="email" disabled value={user?.email || ''} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="nf-field">
                <label>Job Designation</label>
                <select
                  value={profile.role}
                  onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nf-field">
                <label>Phone Number</label>
                <input
                  type="text"
                  placeholder="+1-555-0199"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
            </div>

            <div className="nf-field">
              <label>Company Name</label>
              <input
                type="text"
                placeholder="e.g. Apex Manufacturing Inc."
                value={profile.company}
                onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
              />
            </div>

            <div className="nf-field">
              <label>Profile Picture URL (optional)</label>
              <input
                type="url"
                placeholder="https://..."
                value={profile.avatarUrl}
                onChange={(e) => setProfile((p) => ({ ...p, avatarUrl: e.target.value }))}
              />
            </div>

            <button type="submit" className="nf-btn nf-btn-primary" disabled={savingProfile} style={{ marginTop: 4 }}>
              <Save size={14} /> {savingProfile ? 'Saving...' : 'Update Profile'}
            </button>
          </form>
        </div>

        {/* Password Management */}
        <div className="nf-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Lock size={16} color="var(--accent-blue)" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Change Password</h3>
          </div>

          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="nf-field">
              <label>Current Password</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>

            <div className="nf-field">
              <label>New Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>

            <div className="nf-field">
              <label>Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </div>

            <button type="submit" className="nf-btn nf-btn-primary" disabled={savingPassword} style={{ marginTop: 4 }}>
              <Lock size={14} /> {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
