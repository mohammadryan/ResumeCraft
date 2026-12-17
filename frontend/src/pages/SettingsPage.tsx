import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { accountApi } from '@/api/account';
import { useAuth } from '@/auth/AuthContext';
import { PageHeading } from '@/components/layout/PageHeading';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Modal,
  TextInput,
  useToast,
} from '@/components/ui';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError(null);
    if (!displayName.trim()) {
      setProfileError('Display name is required.');
      return;
    }
    setProfileSaving(true);
    try {
      const updated = await accountApi.updateProfile(displayName.trim());
      setUser(updated);
      push('Profile updated.', 'success');
    } catch (error) {
      setProfileError(getErrorMessage(error));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    if (passwords.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setPasswordSaving(true);
    try {
      await accountApi.changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      push('Password changed. Other sessions were signed out.', 'success');
    } catch (error) {
      const fields = getFieldErrors(error);
      setPasswordError(fields.currentPassword ?? fields.newPassword ?? getErrorMessage(error));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await accountApi.deleteAccount();
      await logout();
      navigate('/', { replace: true });
    } catch (error) {
      setDeleteError(getErrorMessage(error));
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeading title="Account settings" description="Manage your profile, password and account data." />

      <Card>
        <CardHeader title="Profile" description="This name appears across the app." />
        <CardBody>
          <form onSubmit={handleProfileSubmit} className="max-w-md space-y-4" noValidate>
            {profileError && <Alert variant="error">{profileError}</Alert>}
            <Field label="Email" htmlFor="settings-email" hint="Email addresses cannot be changed.">
              <TextInput id="settings-email" value={user?.email ?? ''} readOnly disabled />
            </Field>
            <Field label="Display name" htmlFor="settings-name" required>
              <TextInput
                id="settings-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                invalid={Boolean(profileError)}
              />
            </Field>
            <Button type="submit" loading={profileSaving}>
              Save changes
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Password" description="Changing your password signs out other sessions." />
        <CardBody>
          <form onSubmit={handlePasswordSubmit} className="max-w-md space-y-4" noValidate>
            {passwordError && <Alert variant="error">{passwordError}</Alert>}
            <Field label="Current password" htmlFor="current-password" required>
              <TextInput
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(event) =>
                  setPasswords((current) => ({ ...current, currentPassword: event.target.value }))
                }
              />
            </Field>
            <Field label="New password" htmlFor="new-password" required hint="At least 8 characters.">
              <TextInput
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={passwords.newPassword}
                onChange={(event) =>
                  setPasswords((current) => ({ ...current, newPassword: event.target.value }))
                }
              />
            </Field>
            <Field label="Confirm new password" htmlFor="confirm-password" required>
              <TextInput
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={passwords.confirmPassword}
                onChange={(event) =>
                  setPasswords((current) => ({ ...current, confirmPassword: event.target.value }))
                }
              />
            </Field>
            <Button type="submit" loading={passwordSaving}>
              Change password
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card className="border-red-200">
        <CardHeader title="Delete account" description="Permanently remove your account and all stored data." />
        <CardBody>
          <p className="max-w-2xl text-sm text-slate-600">
            This deletes your resumes, versions, AI history and login credentials. This action cannot be
            undone.
          </p>
          <Button variant="danger" className="mt-4" onClick={() => setDeleteOpen(true)}>
            Delete my account
          </Button>
        </CardBody>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteConfirm('');
          setDeleteError(null);
        }}
        title="Delete your account?"
        description="Type DELETE to confirm. All of your data will be permanently removed."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteOpen(false);
                setDeleteConfirm('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              disabled={deleteConfirm !== 'DELETE'}
              onClick={handleDelete}
            >
              Delete account
            </Button>
          </>
        }
      >
        {deleteError && (
          <Alert variant="error" className="mb-4">
            {deleteError}
          </Alert>
        )}
        <Field label="Confirmation" htmlFor="delete-confirm">
          <TextInput
            id="delete-confirm"
            value={deleteConfirm}
            placeholder="DELETE"
            onChange={(event) => setDeleteConfirm(event.target.value)}
          />
        </Field>
      </Modal>
    </div>
  );
}
