import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';

const CATEGORIES = ['Session', 'Payment', 'Tutor or learner behaviour', 'Technical problem', 'Other'];
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const blank = { category: 'Session', bookingId: '', subject: '', details: '' };

// Learners and tutors: tell PTP about a problem, and see PTP's replies.
export default function Complaints() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState(blank);
  const [msg, setMsg] = useState({ text: '', bad: false });
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState('');

  const load = () => api('/complaints/mine').then((d) => setList(d.complaints ?? [])).catch((err) => setMsg({ text: err.message, bad: true }));
  useEffect(() => {
    load();
    api('/bookings/mine').then((d) => setSessions((d.bookings ?? d ?? []).slice(0, 30))).catch(() => {});
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function send(e) {
    e.preventDefault();
    setMsg({ text: '', bad: false });
    if (!form.subject.trim()) return setMsg({ text: 'Add a short subject.', bad: true });
    if (form.details.trim().length < 10) return setMsg({ text: 'Tell us what happened (at least 10 characters).', bad: true });
    setBusy(true);
    try {
      await api('/complaints', { method: 'POST', body: { ...form, subject: form.subject.trim(), details: form.details.trim(), bookingId: form.bookingId || undefined } });
      setForm(blank);
      setMsg({ text: 'Sent. PTP will reply here, usually within 2 working days.', bad: false });
      load();
    } catch (err) {
      setMsg({ text: err.message, bad: true });
    } finally {
      setBusy(false);
    }
  }

  const other = (b) => (user?.role === 'tutor' ? b.learner?.name : b.tutor?.name);

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Complaints</h1><p className="sub">Had a problem with a session, a payment or a person? Tell PTP here. Only the PTP admin sees it.</p></div>
      </div>

      <div className="two">
        <form className="panel pad" onSubmit={send} noValidate>
          <h2>File a complaint</h2>
          <label htmlFor="cat" style={{ marginTop: 0 }}>What is it about?</label>
          <select id="cat" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label htmlFor="sess">Which session? <span className="note">(optional)</span></label>
          <select id="sess" value={form.bookingId} onChange={set('bookingId')}>
            <option value="">Not about one session</option>
            {sessions.map((b) => <option key={b._id} value={b._id}>{b.course} · {other(b) || ''} · {day(b.scheduledAt)}</option>)}
          </select>
          <label htmlFor="subj">Subject</label>
          <input id="subj" maxLength={120} placeholder="e.g. Tutor didn't show up" value={form.subject} onChange={set('subject')} />
          <label htmlFor="det">What happened?</label>
          <textarea id="det" rows="5" maxLength={2000} placeholder="Give the details: what happened, when, and what you'd like PTP to do." value={form.details} onChange={set('details')} />
          <p className={msg.bad ? 'err' : 'ok-msg'} role="status">{msg.text}</p>
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send to PTP'}</button>
        </form>

        <section className="panel">
          <div className="pad"><h2 style={{ margin: 0 }}>Your complaints</h2></div>
          {list === null && <p className="note pad">Loading…</p>}
          {list?.length === 0 && <p className="note pad">Nothing yet. We hope it stays that way.</p>}
          {list?.map((c) => (
            <div key={c._id} className="complaint">
              <button type="button" className="complaint-head" aria-expanded={openId === c._id} onClick={() => setOpenId(openId === c._id ? '' : c._id)}>
                <span><b>{c.subject}</b><span className="note">{c.category} · {day(c.createdAt)}</span></span>
                <span className={`badge ${c.status === 'resolved' ? 'b-ok' : 'b-chk'}`}>{c.status === 'resolved' ? 'Answered' : 'Open'}</span>
              </button>
              {openId === c._id && (
                <div className="complaint-body">
                  {c.booking && <p className="note">Session: {c.booking.course} · {day(c.booking.scheduledAt)}</p>}
                  <p>{c.details}</p>
                  {c.reply
                    ? <div className="complaint-reply"><span className="note">PTP replied{c.resolvedAt ? ` · ${day(c.resolvedAt)}` : ''}</span><p>{c.reply}</p></div>
                    : <p className="note">Waiting for PTP to reply.</p>}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
    </div></main>
  );
}
