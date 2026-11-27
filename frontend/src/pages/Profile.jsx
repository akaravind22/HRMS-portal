import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import {
  User,
  Mail,
  Building,
  Shield,
  Key,
  Lock,
  Calendar,
  CheckCircle2
} from 'lucide-react';

export const Profile = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [nameSaving, setNameSaving] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSaving, setPassSaving] = useState(false);

  const handleUpdateName = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    setNameSaving(true);
    try {
      await authService.updateProfile({ name: name.trim() });
      toast.success('Profile name updated successfully.');
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setNameSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Please fill in current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setPassSaving(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setPassSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-header-title">My Account Profile</h1>
          <p className="page-header-subtitle">
            Manage your personal profile information, security credentials, and view account roles.
          </p>
        </div>
      </div>

      {/* User Info Overview Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.75rem',
              fontWeight: 800
            }}
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: 'var(--neutral-900)' }}>
                {user?.name}
              </h2>
              <StatusBadge status={user?.role} />
              <StatusBadge status={user?.account_status} />
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--neutral-500)', marginTop: '0.25rem' }}>
              {user?.email} • Employee Code: <strong>{user?.employee_code}</strong>
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem',
            marginTop: '1.5rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-light)'
          }}
        >
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Department</span>
            <strong style={{ fontSize: '0.875rem' }}>{user?.department}</strong>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Reporting Manager</span>
            <strong style={{ fontSize: '0.875rem' }}>{user?.manager_name || 'Direct / None'}</strong>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', display: 'block' }}>Account Type</span>
            <strong style={{ fontSize: '0.875rem', textTransform: 'capitalize' }}>
              {user?.role?.replace('_', ' ')}
            </strong>
          </div>
        </div>
      </div>

      {/* Grid: Edit Name & Change Password */}
      <div className="grid-two-col">
        {/* Personal Details */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <User size={18} color="var(--primary)" />
              Personal Details
            </h3>
          </div>

          <form onSubmit={handleUpdateName}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Work Email</label>
              <input
                type="email"
                className="form-control"
                value={user?.email || ''}
                disabled
                style={{ backgroundColor: 'var(--neutral-100)', color: 'var(--neutral-500)' }}
              />
              <span className="form-help">Email is managed by HR administration.</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={nameSaving}
            >
              {nameSaving ? 'Saving...' : 'Update Details'}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Lock size={18} color="var(--primary)" />
              Change Password
            </h3>
          </div>

          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Min 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={passSaving}
            >
              {passSaving ? 'Updating Password...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
