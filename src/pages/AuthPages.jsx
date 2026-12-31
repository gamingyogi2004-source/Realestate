import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowLeft, LockKeyhole, Mail, User, Phone, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-obsidian lg:block">
        <img src="/images/editorial-atelier.jpg" alt="Aurelia interior" className="absolute inset-0 h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/25 to-obsidian/40" />
        <div className="relative flex h-full flex-col justify-between p-14 text-paper">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-paper font-display text-xl text-ink">A</span>
            <span className="font-display text-3xl">Aurelia<span className="text-bronze-light">.</span></span>
          </Link>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-bronze-light">PRIVATE CLIENT ACCESS</p>
            <p className="display mt-5 text-6xl leading-[1.02]">A considered<br />kind of <em className="text-bronze-light">belonging</em>.</p>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-paper/65">Your private portfolio, saved residences and direct line to our architectural advisors.</p>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Lisbon · Porto · Comporta · Algarve</p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-16">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-lg text-paper">A</span>
            <span className="font-display text-2xl">Aurelia<span className="text-bronze">.</span></span>
          </Link>
          <span className="section-num">MEMBERSHIP</span>
          <h1 className="display mt-3 text-5xl sm:text-6xl">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-9">{children}</div>
          <div className="mt-8 border-t border-line pt-6 text-center text-xs text-muted">{footer}</div>
        </motion.div>
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '', rememberMe: false });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(form);
      toast(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(location.state?.from || (user.role === 'admin' || user.role === 'agent' ? '/dashboard' : '/properties'));
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const fillDemo = (role) => {
    const map = {
      admin: ['admin@aurelia.estates', 'Admin@2026Secure!'],
      agent: ['agent@aurelia.estates', 'Agent@2026Secure!'],
      customer: ['customer@aurelia.estates', 'Customer@2026Secure!'],
    };
    setForm((f) => ({ ...f, email: map[role][0], password: map[role][1] }));
  };

  return (
    <AuthShell
      title="Welcome back."
      subtitle="Sign in to access your private collection and tailored advisory."
      footer={<>New to Aurelia? <Link to="/register" className="text-bronze hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="relative">
          <Mail size={15} className="absolute left-4 top-4 text-muted" />
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="field !pl-11" autoComplete="email" />
        </div>
        <div className="relative">
          <LockKeyhole size={15} className="absolute left-4 top-4 text-muted" />
          <input required type={show ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" className="field !pl-11 !pr-11" autoComplete="current-password" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-3.5 text-muted hover:text-ink">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
        </div>
        <div className="flex items-center justify-between text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-muted"><input type="checkbox" checked={form.rememberMe} onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })} className="accent-bronze" /> Remember me for 30 days</label>
          <Link to="/forgot-password" className="text-bronze hover:underline">Forgot password?</Link>
        </div>
        <button disabled={busy} className="btn-dark w-full !py-3.5">{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} /></button>
      </form>

      <div className="mt-8 rounded-2xl border border-line bg-paper p-4">
        <p className="label-micro !text-[9px]">DEMO ACCESS · CLICK TO FILL</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {['admin', 'agent', 'customer'].map((r) => (
            <button key={r} type="button" onClick={() => fillDemo(r)} className="rounded-full border border-line px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition hover:border-bronze hover:text-bronze">{r}</button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(form);
      toast('Your private account is ready');
      navigate('/properties');
    } catch (err) { toast(err.details?.[0]?.message || err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell
      title="Join the list."
      subtitle="Create a private client account to save residences and arrange viewings."
      footer={<>Already a member? <Link to="/login" className="text-bronze hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="relative"><User size={15} className="absolute left-4 top-4 text-muted" /><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="field !pl-11" /></div>
        <div className="relative"><Mail size={15} className="absolute left-4 top-4 text-muted" /><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="field !pl-11" /></div>
        <div className="relative"><Phone size={15} className="absolute left-4 top-4 text-muted" /><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)" className="field !pl-11" /></div>
        <div className="relative"><LockKeyhole size={15} className="absolute left-4 top-4 text-muted" /><input required type="password" minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (10+ chars, upper, lower, number)" className="field !pl-11" /></div>
        <button disabled={busy} className="btn-dark w-full !py-3.5">{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={15} /></button>
        <p className="text-center font-mono text-[9px] uppercase tracking-widest text-muted">New accounts are assigned the Customer role</p>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await (await import('../lib/api')).apiFetch('/api/auth/forgot-password', { method: 'POST', body: { email } });
      setResult(data);
      toast('Reset instructions sent');
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Reset access." subtitle="Enter your email and we will send a secure, time-limited reset link." footer={<Link to="/login" className="inline-flex items-center gap-1 text-bronze hover:underline"><ArrowLeft size={13} /> Back to sign in</Link>}>
      {result ? (
        <div className="rounded-2xl bg-paper p-6">
          <CheckCircle2 size={24} className="text-bronze" />
          <p className="mt-3 text-sm">{result.message}</p>
          {result.devResetUrl && <div className="mt-5 rounded-xl bg-ink p-4 text-paper"><p className="label-micro !text-bronze-light">DEVELOPMENT RESET LINK</p><a href={result.devResetUrl} className="mt-2 block break-all font-mono text-xs underline">{result.devResetUrl}</a></div>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="relative"><Mail size={15} className="absolute left-4 top-4 text-muted" /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="field !pl-11" /></div>
          <button disabled={busy} className="btn-dark w-full !py-3.5">{busy ? 'Sending…' : 'Send reset link'} <ArrowRight size={15} /></button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { apiFetch } = await import('../lib/api');
      const data = await apiFetch('/api/auth/reset-password', { method: 'POST', body: { token, password } });
      toast(data.message);
      navigate('/login');
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="New password." subtitle="Choose a strong password for your account." footer={<Link to="/login" className="text-bronze hover:underline">Back to sign in</Link>}>
      {!token ? <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Missing reset token. Please request a new link.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <input required type="password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (10+ chars, upper, lower, number)" className="field" />
          <button disabled={busy} className="btn-dark w-full !py-3.5">{busy ? 'Updating…' : 'Update password'} <ArrowRight size={15} /></button>
        </form>
      )}
    </AuthShell>
  );
}

export function Forbidden() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <span className="section-num">403 · ACCESS RESTRICTED</span>
      <h1 className="display mt-5 text-6xl">This door is <em className="text-bronze">private</em>.</h1>
      <p className="mt-5 text-sm leading-relaxed text-muted">Your account does not have permission to access this area. If you believe this is an error, contact your platform administrator.</p>
      <Link to="/" className="btn-dark mt-8">Return home</Link>
    </div>
  );
}
