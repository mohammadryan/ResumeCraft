import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Brand';
import { Alert, Button, Field, TextInput } from '@/components/ui';
import { useAuth } from '@/auth/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { signupSchema, toFieldErrors } from '@/lib/validation';

const initialValues = { displayName: '', email: '', password: '', confirmPassword: '' };

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await signup(parsed.data.displayName, parsed.data.email, parsed.data.password);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key: keyof typeof initialValues) => (event: ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  return (
    <div className="flex min-h-full flex-col bg-panel">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Link to="/" aria-label="ResumeCraft home">
          <Logo />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            <h1 className="text-2xl font-bold text-navy">Create your account</h1>
            <p className="mt-1 text-sm text-slate-600">Start building your tailored resume in minutes.</p>

            {formError && (
              <Alert variant="error" className="mt-6">
                {formError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Field label="Full name" htmlFor="signup-name" required error={errors.displayName}>
                <TextInput
                  id="signup-name"
                  name="name"
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  value={values.displayName}
                  invalid={Boolean(errors.displayName)}
                  onChange={update('displayName')}
                />
              </Field>

              <Field label="Email" htmlFor="signup-email" required error={errors.email}>
                <TextInput
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={values.email}
                  invalid={Boolean(errors.email)}
                  onChange={update('email')}
                />
              </Field>

              <Field
                label="Password"
                htmlFor="signup-password"
                required
                error={errors.password}
                hint="At least 8 characters."
              >
                <TextInput
                  id="signup-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={values.password}
                  invalid={Boolean(errors.password)}
                  onChange={update('password')}
                />
              </Field>

              <Field
                label="Confirm password"
                htmlFor="signup-confirm"
                required
                error={errors.confirmPassword}
              >
                <TextInput
                  id="signup-confirm"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={values.confirmPassword}
                  invalid={Boolean(errors.confirmPassword)}
                  onChange={update('confirmPassword')}
                />
              </Field>

              <Button type="submit" fullWidth size="lg" loading={submitting}>
                Create account
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="rc-link">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
