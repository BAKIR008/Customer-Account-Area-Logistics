import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '@/components/shared/logo';
import { useAuth } from '@/hooks/use-auth';

export default function AuthPage() {
  const { login, register, demoLogin } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, company });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card-grid">
        <section className="auth-showcase">
          <div>
            <Logo inverse />
            <div className="auth-badge">
              <Sparkles size={14} />
              Live Customer Operations Portal
            </div>
            <h1>Track every parcel, invoice, and dispatch request in one place.</h1>
            <p>
              Built for Atlas &amp; Co. and CAA Logistics partners with persistent SQLite records,
              instant shipment booking, online invoice settlement, and real-time support threads.
            </p>
          </div>

          <ul className="auth-highlights">
            <li>
              <CheckCircle2 size={17} />
              <span>Real-time shipment timeline &amp; instant dispatch booking</span>
            </li>
            <li>
              <CheckCircle2 size={17} />
              <span>Downloadable receipts &amp; one-click invoice settlement</span>
            </li>
            <li>
              <CheckCircle2 size={17} />
              <span>Encrypted JWT sessions &amp; persistent support conversations</span>
            </li>
          </ul>
        </section>

        <section className="auth-form-panel">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create account
            </button>
          </div>

          <div className="auth-heading">
            <h2>{mode === 'login' ? 'Welcome back' : 'Open a customer account'}</h2>
            <p>
              {mode === 'login'
                ? 'Sign in with your CAA Logistics portal credentials or explore the demo workspace.'
                : 'Register your company to start booking deliveries and tracking invoices.'}
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <>
                <label>
                  Full name
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Blake"
                  />
                </label>
                <label>
                  Company name
                  <input
                    required
                    minLength={2}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Atlas & Co."
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="olivia@atlasandco.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </label>

            <button type="submit" className="primary-btn auth-submit" disabled={submitting}>
              <Lock size={15} />
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in to portal'
                  : 'Create customer account'}
            </button>
          </form>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="demo-login-btn"
            onClick={handleDemo}
            disabled={submitting}
          >
            <div>
              <strong>Continue as Olivia Martin (Demo Account)</strong>
              <small>Atlas &amp; Co. · Preloaded with shipments, invoices &amp; tickets</small>
            </div>
            <ArrowRight size={17} />
          </button>

          <div className="auth-security-foot">
            <ShieldCheck size={15} />
            <span>Protected by bcrypt password hashing &amp; JWT session tokens</span>
          </div>
        </section>
      </div>
    </div>
  );
}
