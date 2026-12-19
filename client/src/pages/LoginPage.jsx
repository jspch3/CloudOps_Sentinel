import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, FlaskConical, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (role) => {
    if (role === 'ADMIN') {
      setEmail('admin@cloudops.local');
      setPassword('Admin@1234');
    } else {
      setEmail('engineer@cloudops.local');
      setPassword('Engineer@1234');
    }
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-borderline bg-card shadow-2xl md:grid-cols-2">
        {/* Left Branding Panel */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-[#0e1a33] via-[#0c1324] to-[#0b1f2e] p-8 md:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">CloudOps Sentinel</h1>
                <p className="text-xs text-cyan-300/90">Frigga Cloud Labs Assessment</p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug text-white">
              Monitor simulated infrastructure with clarity and control.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              A full-stack MERN monitoring console showcasing JWT authentication, RBAC, automated
              threshold incident detection, simulated CI/CD rollouts, and centralized logs.
            </p>

            <ul className="mt-6 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live server metrics calculated from MongoDB
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Automatic incident creation with deduplication
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                Simulated CI/CD pipeline progression &amp; logs
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200/90">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <FlaskConical className="h-4 w-4 shrink-0" />
              Educational Simulation Platform
            </div>
            <p className="mt-1 leading-relaxed">
              This dashboard does not connect to live cloud infrastructure. All metrics, servers,
              and deployment events are simulated.
            </p>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-8">
          <div className="mb-6 flex items-center gap-2.5 md:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-base font-bold text-white">CloudOps Sentinel</span>
          </div>

          <h2 className="text-xl font-bold text-white">Sign in to your console</h2>
          <p className="mt-1 text-sm text-slate-400">
            Enter your credentials to access the monitoring dashboard.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label-dark">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="engineer@cloudops.local"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label-dark">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo Account Quick Fill */}
          <div className="mt-6 rounded-xl border border-borderline bg-surface p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Demo Accounts (after running seed)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('ADMIN')}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-2 text-left text-xs transition hover:bg-cyan-500/20"
              >
                <p className="font-semibold text-cyan-300">Admin</p>
                <p className="truncate text-[10px] text-slate-400">admin@cloudops.local</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('ENGINEER')}
                className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-2 text-left text-xs transition hover:bg-blue-500/20"
              >
                <p className="font-semibold text-blue-300">Engineer</p>
                <p className="truncate text-[10px] text-slate-400">engineer@cloudops.local</p>
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-blue-400 hover:underline">
              Create Engineer Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
