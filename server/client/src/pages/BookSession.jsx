import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { modesOf, MODE_LABEL } from './tutorShared.js';
import { api } from '../api.js';
import Avatar from '../components/Avatar.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { play } from '../components/Transitions.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const pad = (n) => String(n).padStart(2, '0');
const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function BookSession() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [tutor, setTutor] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({ course: '', date: '', time: '16:00', note: '', mode: 'online' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/tutors/${id}`)
      .then((d) => {
        setTutor(d.profile);
        setForm((f) => ({ ...f, course: d.profile.courses?.[0]?.code || '', mode: modesOf(d.profile)[0] }));
      })
      .catch((err) => setLoadError(err.message));
  }, [id]);

  if (loadError) return (
    <main><div className="wrap">
      <Link to="/tutors" className="btn line sm">← Back to tutors</Link>
      <div className="panel pad" style={{ marginTop: 16 }}><h1>Tutor not found</h1><p className="sub">{loadError}</p></div>
    </div></main>
  );
  if (!tutor) return <main><div className="wrap"><p className="sub">Loading…</p></div></main>;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const creditUsed = Math.min(user?.credit || 0, tutor.sessionPrice);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.course || !form.date || !form.time) return setError('Choose a course, a date and a time.');
    const scheduledAt = new Date(`${form.date}T${form.time}`);
    if (scheduledAt <= new Date()) return setError('Choose a time in the future.');
    setBusy(true);
    try {
      const d = await api('/bookings', {
        method: 'POST',
        body: { tutorProfileId: tutor._id, course: form.course, scheduledAt: scheduledAt.toISOString(), note: form.note.trim(), mode: form.mode },
      });
      const booking = d.booking ?? d;
      if (typeof d.credit === 'number') setUser({ ...user, credit: d.credit });
      await play('ribbon');
      // Fully covered by PTP credit: nothing to pay, so skip the payment page.
      navigate(booking.status === 'confirmed' ? '/bookings?paid=credit' : `/pay/${booking._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main><div className="wrap">
      <Link to={`/tutors/${tutor._id}`} className="btn line sm">← Back to profile</Link>
      <div className="head" style={{ marginTop: 16 }}>
        <div><h1>Book a session</h1><p className="sub">with {tutor.user?.name}</p></div>
      </div>

      <div className="two">
        <form className="panel pad" onSubmit={submit} noValidate>
          <label htmlFor="course" style={{ marginTop: 0 }}>Course</label>
          <select id="course" value={form.course} onChange={set('course')}>
            {(tutor.courses || []).map((c) => (
              <option key={c.code} value={c.code}>{c.code}{c.title ? ` · ${c.title}` : ''}</option>
            ))}
          </select>

          <div className="row2">
            <div>
              <label htmlFor="date">Date</label>
              <input id="date" type="date" min={toDateInput(tomorrow)} value={form.date} onChange={set('date')} />
            </div>
            <div>
              <label htmlFor="time">Start time</label>
              <input id="time" type="time" value={form.time} onChange={set('time')} />
            </div>
          </div>
          <label style={{ marginTop: 16 }}>How do you want to meet?</label>
          <div className="mode-pick" role="radiogroup" aria-label="How do you want to meet?">
            {modesOf(tutor).map((m) => (
              <label key={m} className={'mode-opt' + (form.mode === m ? ' on' : '')}>
                <input type="radio" name="mode" value={m} checked={form.mode === m} onChange={set('mode')} />
                <span><b>{m === 'online' ? '💻' : '📍'} {MODE_LABEL[m]}</b>
                  <span className="note">{m === 'online' ? 'Video call in the session room' : tutor.campusSpot || 'On campus'}</span></span>
              </label>
            ))}
          </div>
          {tutor.availability && <p className="hint">{tutor.user?.name?.split(' ')[0]} is usually free: {tutor.availability}</p>}

          <label htmlFor="note">What do you need help with? <span className="note">(optional)</span></label>
          <textarea id="note" rows="4" maxLength={500} placeholder="e.g. Recursion, and questions 3–5 from the past paper" value={form.note} onChange={set('note')} />

          <p className="err" role="alert">{error}</p>
          <button className="btn" disabled={busy}>{busy ? 'Booking…' : (tutor.sessionPrice - creditUsed <= 0 ? 'Book, paid with your credit' : 'Book and go to payment')}</button>
        </form>

        <aside className="panel">
          <div className="pad profile-top">
            <Avatar user={tutor.user} size={44} />
            <div><b>{tutor.user?.name}</b><p className="note">{tutor.sessionMinutes || 60}-minute session · {form.mode === 'campus' ? `On campus, ${tutor.campusSpot || ''}` : 'Online'}</p></div>
          </div>
          <div className="pad">
            <div className="line-item"><span>Price per session</span><b>{ghs(tutor.sessionPrice)}</b></div>
            {creditUsed > 0 && <div className="line-item"><span>Your PTP credit</span><b>− {ghs(creditUsed)}</b></div>}
            <div className="line-item total"><span>You pay</span><b>{ghs(tutor.sessionPrice - creditUsed)}</b></div>
            <p className="note" style={{ marginTop: 12 }}>
              Next you'll send this amount to PTP by MoMo. Your booking is confirmed once PTP checks the payment.
            </p>
          </div>
        </aside>
      </div>
    </div></main>
  );
}
