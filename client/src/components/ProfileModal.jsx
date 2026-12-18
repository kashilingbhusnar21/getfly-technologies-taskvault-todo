import React, { useState } from 'react';
import { changePassword, updateProfile } from '../api/todoApi';

export default function ProfileModal({ user, onClose, onUserUpdated }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleProfileSave(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setSaving(true);
      const updated = await updateProfile({ name: name.trim(), email: email.trim() });
      onUserUpdated(updated);
      setSuccess('Profile details updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setSaving(true);
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setSuccess('Password changed successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div className="modal">
        <div className="modal-header">
          <h2 id="profile-title">Account Profile</h2>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <form onSubmit={handleProfileSave}>
          <div className="form-group">
            <label htmlFor="prof-name">Name</label>
            <input
              id="prof-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-email">Email</label>
            <input
              id="prof-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Save Profile
            </button>
          </div>
        </form>

        <hr style={{ margin: '18px 0', border: 0, borderTop: '1px solid var(--border)' }} />

        <h3 style={{ margin: '0 0 10px', fontSize: '1rem' }}>Change Password</h3>
        <form onSubmit={handlePasswordSave}>
          <div className="form-group">
            <label htmlFor="curr-pwd">Current Password</label>
            <input
              id="curr-pwd"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-pwd">New Password</label>
            <input
              id="new-pwd"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="submit" className="btn btn-secondary" disabled={saving}>
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
