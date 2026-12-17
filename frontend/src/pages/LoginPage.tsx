import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Brand';
import { Alert, Button, Field, TextInput } from '@/components/ui';
import { useAuth } from '@/auth/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { loginSchema, toFieldErrors } from '@/lib/validation';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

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
            <h1 className="text-2xl font-bold text-navy">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-600">Log in to continue crafting your resume.</p>

            {formError && (
              <Alert variant="error" className="mt-6">
                {formError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Field label="Email" htmlFor="login-email" required error={errors.email}>
                <TextInput
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={values.email}
                  invalid={Boolean(errors.email)}
                  onChange={(event) => setValues((v) => ({ ...v, email: event.target.value }))}
                />
              </Field>

              <Field label="Password" htmlFor="login-password" required error={errors.password}>
                <TextInput
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={values.password}
                  invalid={Boolean(errors.password)}
                  onChange={(event) => setValues((v) => ({ ...v, password: event.target.value }))}
                />
              </Field>

              <Button type="submit" fullWidth size="lg" loading={submitting}>
                Log in
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="rc-link">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
