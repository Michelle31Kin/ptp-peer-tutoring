import { useEffect, useState } from 'react';
import { api, openFile } from '../api.js';
import Avatar from '../components/Avatar.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const day = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export default function AdminTutors() {
  const [tutors, setTutors] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () =>
    api('/admin/tutors/pending').then((d) => setTutors(d.tutors ?? [])).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function act(t, action) {
    const name = t.user?.name || 'this tutor';
    if (action === 'reject' && !window.confirm(`Reject ${name}? Their tutor profile will be removed. Their account stays.`)) return;
    setBusy(t._id);
    setError('');
    try {
      if (action === 'approve') await api(`/admin/tutors/${t._id}/approve`, { method: 'PATCH' });
      else await api(`/admin/tutors/${t._id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  const transcript = (t) => openFile(`/uploads/transcript/${t._id}`).catch((err) => setError(err.message));

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Approve tutors</h1>
          <p className="sub">{tutors ? `${tutors.length} waiting` : 'Loading…'} · check each transcript matches the grades they entered.</p>
        </div>
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      {tutors && tutors.length === 0 && <div className="panel empty">No tutors waiting for approval.</div>}

      <div className="cards">
        {(tutors || []).map((t) => (
          <article key={t._id} className="panel">
            <div className="pad profile-top">
              <Avatar user={t.user} size={48} />
              <div style={{ flex: 1 }}>
                <h3>{t.user?.name}</h3>
                <p className="note">{t.user?.email} · {t.user?.phone || 'no phone'} · applied {day(t.createdAt)}</p>
              </div>
              <div className="num"><b>{ghs(t.sessionPrice)}</b><div className="note">per {t.sessionMinutes}-min session</div></div>
            </div>
            {t.bio && <div className="pad"><p>{t.bio}</p></div>}
            <table>
              <thead><tr><th>Course</th><th>Title</th><th>Grade they entered</th></tr></thead>
              <tbody>
                {(t.courses || []).map((c) => (
                  <tr key={c.code}><td><span className="tag">{c.code}</span></td><td>{c.title || '—'}</td><td><b>{c.grade || '—'}</b></td></tr>
                ))}
              </tbody>
            </table>
            <div className="pad card-actions">
              {t.transcript?.file
                ? <button className="btn line sm" onClick={() => transcript(t)}>View transcript</button>
                : <span className="badge b-pay">No transcript uploaded</span>}
              <span style={{ flex: 1 }} />
              <button className="btn sm badb" disabled={busy === t._id} onClick={() => act(t, 'reject')}>Reject</button>
              <button className="btn sm okb" disabled={busy === t._id} onClick={() => act(t, 'approve')}>Approve</button>
            </div>
          </article>
        ))}
      </div>
    </div></main>
  );
}
