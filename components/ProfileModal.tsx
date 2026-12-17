'use client';

import React, { useState } from 'react';
import { KeyRound, User as UserIcon, X } from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';
import { TASK_LIMITS } from '@/lib/tasks';

interface ProfileModalProps {
  onClose: () => void;
}

export function ProfileModal({ onClose }: ProfileModalProps) {
  const {
    user,
    profile,
    hasPasswordProvider,
    updateProfileDetails,
    changePassword,
  } = useFirebaseAuth();

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [bio, setBio] = useState(profile?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setProfileStatus({ type: 'error', message: 'Display name is required.' });
      return;
    }
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      await updateProfileDetails(trimmedName, bio.trim());
      setProfileStatus({
        type: 'success',
        message: 'Profile details updated successfully.',
      });
    } catch (err) {
      setProfileStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update profile details.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword) {
      setPasswordStatus({
        type: 'error',
        message: 'Please enter your current password.',
      });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({
        type: 'error',
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: 'error',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to change password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const email = profile?.email || user?.email || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2
            id="profile-modal-title"
            className="font-display text-base font-semibold text-slate-900"
          >
            Profile &amp; Account Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Basic Profile Section */}
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserIcon className="w-4 h-4 text-slate-600" />
              <h3>Basic Profile Details</h3>
            </div>

            {profileStatus && (
              <div
                role="status"
                className={`p-3 rounded-lg border text-xs ${
                  profileStatus.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {profileStatus.message}
              </div>
            )}

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Account Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                readOnly
                disabled
                className="w-full px-3.5 py-2 text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-lg cursor-not-allowed"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-medium text-slate-700"
                >
                  Display Name
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {displayName.length}/{TASK_LIMITS.DISPLAY_NAME_MAX}
                </span>
              </div>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={TASK_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="profile-bio"
                  className="text-xs font-medium text-slate-700"
                >
                  Role or Bio
                </label>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {bio.length}/{TASK_LIMITS.BIO_MAX}
                </span>
              </div>
              <textarea
                id="profile-bio"
                rows={2}
                maxLength={TASK_LIMITS.BIO_MAX}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., Product Designer, Weekly Sprint Planner"
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          <div className="h-px bg-slate-200" />

          {/* Password Change Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <KeyRound className="w-4 h-4 text-slate-600" />
              <h3>Change Password</h3>
            </div>

            {hasPasswordProvider ? (
              <form onSubmit={handlePasswordChange} className="space-y-3.5">
                {passwordStatus && (
                  <div
                    role="status"
                    className={`p-3 rounded-lg border text-xs ${
                      passwordStatus.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {passwordStatus.message}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="current-password"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Current Password
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter your current password"
                    className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      New Password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                You signed in using Google authentication. Password management and security settings are managed directly through your Google account.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
