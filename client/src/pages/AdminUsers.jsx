import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Avatar from '../components/Avatar.jsx';
import { ghs, day } from './tutorShared.js';

const TABS = [['', 'Everyone'], ['learner', 'Learners'], ['tutor', 'Tutors'], ['admin', 'Admins']];

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => api('/admin/users' + (role ? `?role=${role}` : '')).then((d) => setUsers(d.users ?? [])).catch((err) => setError(err.message));
  useEffect(() => { setUsers(null); load(); }, [role]);

  async function remove(u) {
    const sure = window.confirm(`Remove ${u.name} (${u.email}) for good?\n\nTheir account, ${u.role === 'tutor' ? 'tutor profile, transcript, ' : ''}photo and messages will be deleted. This cannot be undone.`);
    if (!sure) return;
    setBusy(u.id); setError(''); setDone('');
    try {
      const d = await api(`/admin/users/${u.id}`, { method: 'DELETE' });
      setDone(d.message);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  const needle = q.trim().toLowerCase();
  const shown = (users || []).filter((u) => !needle || [u.name, u.email, u.phone].some((x) => String(x || '').toLowerCase().includes(needle)));

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>Users</h1><p className="sub">{users ? `${shown.length} shown` : 'Loading…'}</p></div></div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={role === k} className={role === k ? 'on' : ''} onClick={() => setRole(k)}>{label}</button>)}
      </div>
      <div className="filters"><div><label htmlFor="q">Search</label><input id="q" placeholder="Name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {error && <p className="err" role="alert">{error}</p>}
      <p className="ok-msg" role="status">{done}</p>

      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Details</th><th>Joined</th><th></th></tr></thead>
          <tbody>
            {users && shown.length === 0 && <tr><td colSpan="7" className="empty">No users found.</td></tr>}
            {shown.map((u) => (
              <tr key={u.id}>
                <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar user={u} size={30} /><b>{u.name}</b></div></td>
                <td>{u.email}</td>
                <td className="mono">{u.phone || '—'}</td>
                <td>{u.role}</td>
                <td className="note">
                  {u.role === 'tutor' && (u.tutor ? <>{u.tutor.verified ? 'Approved' : 'Awaiting approval'}{u.tutor.ratingCount ? ` · ${Number(u.tutor.ratingAvg).toFixed(1)}★` : ''}</> : 'No profile yet')}
                  {u.role === 'learner' && <>{u.bookings} booking{u.bookings === 1 ? '' : 's'}{u.credit > 0 ? ` · ${ghs(u.credit)} credit` : ''}</>}
                </td>
                <td>{day(u.createdAt)}</td>
                <td className="num actions">{u.role !== 'admin' && <>
                  <Link to={`/messages?with=${u.id}`} className="btn sm line">Message</Link>
                  <button className="btn sm badb" disabled={busy === u.id} onClick={() => remove(u)}>{busy === u.id ? 'Removing…' : 'Remove'}</button>
                </>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
