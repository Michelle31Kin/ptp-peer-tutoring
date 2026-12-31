import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import { homeFor, useAuth } from '../auth/AuthContext.jsx';
import { play } from '../components/Transitions.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

const DOMAIN = '@st.ug.edu.gh';

export default function Signup() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: 'learner', name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    const email = form.email.trim().toLowerCase();
    if (!form.name.trim() || !email || !form.password) return setError('Fill in your name, email and password.');
    if (!email.endsWith(DOMAIN)) return setError(`Use your university email (${DOMAIN}).`);
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      const u = await register({ ...form, name: form.name.trim(), email, phone: form.phone.trim() }, () => play('cap'));
      navigate(homeFor(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Create a student account</h1>
      <p className="sub">Only {DOMAIN} emails can sign up.</p>
      <form onSubmit={submit} noValidate>
        <p className="lbl">I want to</p>
        <div className="roles" role="radiogroup">
          {[['learner', 'Get tutoring'], ['tutor', 'Tutor others']].map(([value, text]) => (
            <label key={value}>
              <input type="radio" name="role" value={value} checked={form.role === value} onChange={set('role')} />
              {text}
            </label>
          ))}
        </div>
        <label htmlFor="name">Full name</label>
        <input id="name" autoComplete="name" value={form.name} onChange={set('name')} />
        <label htmlFor="email">University email</label>
        <input id="email" type="email" autoComplete="email" placeholder={`you${DOMAIN}`} value={form.email} onChange={set('email')} />
        <label htmlFor="phone">MoMo number</label>
        <input id="phone" type="tel" autoComplete="tel" placeholder="024 000 0000" value={form.phone} onChange={set('phone')} />
        <p className="hint">{form.role === 'tutor' ? 'PTP pays your earnings to this number.' : 'The number you will pay from.'}</p>
        <label htmlFor="password">Password</label>
        <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        <p className="hint">At least 8 characters.</p>
        <p className="err" role="alert">{error}</p>
        <button className="btn full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
