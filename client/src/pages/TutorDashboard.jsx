import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { ghs, when } from './tutorShared.js';

export default function TutorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(undefined);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/tutors/me').then((d) => setProfile(d.profile)).catch((err) => setError(err.message));
    api('/bookings/mine').then((d) => setBookings(d.bookings ?? [])).catch(() => {});
  }, []);

  const first = user?.name?.split(' ')[0] || '';
  if (profile === undefined && !error) return <main><div className="wrap"><p className="sub">Loading…</p></div></main>;

  // 1. No profile yet
  if (!profile) return (
    <main><div className="wrap">
      <div className="head"><div><h1>Hi {first}</h1><p className="sub">Let's get you set up as a tutor.</p></div></div>
      {error && <p className="err">{error}</p>}
      <div className="panel pad steps-card">
        <h2>Three steps to start tutoring</h2>
        <ol className="steps">
          <li className="now"><b>Fill in your tutor profile</b><span>Courses you got A or B+ in, your price per session and when you're free.</span></li>
          <li><b>Upload your transcript</b><span>Only the PTP admin sees it. It proves your grades.</span></li>
          <li><b>Wait for approval</b><span>PTP checks your transcript, then learners can find and book you.</span></li>
        </ol>
        <Link to="/tutor/profile" className="btn">Set up my profile</Link>
      </div>
    </div></main>
  );

  // 2. Waiting for approval
  if (!profile.verified) {
    const hasTranscript = Boolean(profile.transcript?.file);
    return (
      <main><div className="wrap">
        <div className="head"><div><h1>Hi {first}</h1><p className="sub">Your profile is waiting for approval.</p></div></div>
        <div className="panel pad steps-card">
          <span className="badge b-chk">Awaiting approval</span>
          <ol className="steps" style={{ marginTop: 14 }}>
            <li className="done"><b>Profile saved</b><span>{profile.courses?.length} course{profile.courses?.length === 1 ? '' : 's'} · {ghs(profile.sessionPrice)} per {profile.sessionMinutes}-min session</span></li>
            <li className={hasTranscript ? 'done' : 'now'}><b>{hasTranscript ? 'Transcript uploaded' : 'Upload your transcript'}</b><span>{hasTranscript ? profile.transcript.originalName : 'PTP needs it to check your grades.'}</span></li>
            <li className={hasTranscript ? 'now' : ''}><b>PTP review</b><span>Usually within 1–2 days. You'll appear in search once approved.</span></li>
          </ol>
          <Link to="/tutor/profile" className="btn line">{hasTranscript ? 'Edit my profile' : 'Upload transcript'}</Link>
        </div>
      </div></main>
    );
  }

  // 3. Approved
  const now = new Date();
  const upcoming = bookings.filter((b) => b.status === 'confirmed').sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const done = bookings.filter((b) => b.status === 'completed');
  const collected = done.reduce((s, b) => s + (b.amount || 0), 0);
  const next = upcoming.find((b) => new Date(b.scheduledAt) >= now);

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Hi {first}</h1><p className="sub">{ghs(profile.sessionPrice)} per {profile.sessionMinutes}-min session · {profile.courses?.map((c) => c.code).join(', ')}</p></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to={`/tutors/${profile._id}`} className="btn line sm">View public profile</Link>
          <Link to="/tutor/profile" className="btn line sm">Edit profile</Link>
        </div>
      </div>

      <div className="stats">
        <div><b>{upcoming.length}</b><span>upcoming sessions</span></div>
        <div><b>{done.length}</b><span>sessions completed</span></div>
        <div><b>{profile.ratingCount ? Number(profile.ratingAvg).toFixed(1) : '–'}</b><span>average rating{profile.ratingCount ? ` (${profile.ratingCount})` : ''}</span></div>
        <div><b>{ghs(collected)}</b><span>collected by PTP for you</span></div>
      </div>

      <div className="two">
        <section>
          <div className="head sm"><h2>Upcoming sessions</h2><Link to="/tutor/sessions">All sessions</Link></div>
          <div className="panel scroll">
            <table className="stack">
              <thead><tr><th>When</th><th>Course</th><th>Learner</th><th>Note</th></tr></thead>
              <tbody>
                {upcoming.length === 0 && <tr><td colSpan="4" className="empty">No confirmed sessions yet.</td></tr>}
                {upcoming.slice(0, 5).map((b) => (
                  <tr key={b._id}>
                    <td>{when(b.scheduledAt)}</td>
                    <td><span className="tag">{b.course}</span></td>
                    <td>{b.learner?.name}<div className="note">{b.learner?.phone}</div></td>
                    <td className="note">{b.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <aside className="next-card">
          <p className="note">Next session</p>
          {next ? (
            <>
              <p className="next-when">{when(next.scheduledAt)}</p>
              <p><span className="tag dark">{next.course}</span> with <b>{next.learner?.name}</b></p>
              {next.note && <p className="note" style={{ marginTop: 8 }}>“{next.note}”</p>}
              <Link to={`/room/${next._id}`} className="btn sm ink" style={{ marginTop: 12 }}>Open session room</Link>
            </>
          ) : <p style={{ marginTop: 6 }}>Nothing booked yet.</p>}
        </aside>
      </div>
    </div></main>
  );
}
