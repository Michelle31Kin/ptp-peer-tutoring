import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, upload } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import { day } from './tutorShared.js';

const NETWORKS = ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'];
const GRADES = ['A', 'B+'];
const blankCourse = { code: '', title: '', grade: 'A' };

export default function TutorProfileEdit() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [verified, setVerified] = useState(false);
  const [msg, setMsg] = useState({ text: '', bad: false });
  const [busy, setBusy] = useState('');
  const photoInput = useRef(null);
  const transcriptInput = useRef(null);

  useEffect(() => {
    api('/tutors/me')
      .then(({ profile: p }) => {
        setForm({
          bio: p?.bio || '',
          sessionPrice: p?.sessionPrice ?? '',
          sessionMinutes: p?.sessionMinutes ?? 60,
          availability: p?.availability || '',
          momoNetwork: p?.momoNetwork || 'MTN MoMo',
          meetModes: p?.meetModes?.length ? p.meetModes : ['online'],
          campusSpot: p?.campusSpot || '',
          courses: p?.courses?.length ? p.courses.map((c) => ({ code: c.code, title: c.title || '', grade: c.grade || 'A' })) : [{ ...blankCourse }],
        });
        setTranscript(p?.transcript || null);
        setVerified(Boolean(p?.verified));
      })
      .catch((err) => setMsg({ text: err.message, bad: true }));
  }, []);

  if (!form) return <main><div className="wrap"><p className="sub">{msg.text || 'Loading…'}</p></div></main>;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setCourse = (i, key) => (e) => {
    const courses = form.courses.map((c, j) => (j === i ? { ...c, [key]: e.target.value } : c));
    setForm({ ...form, courses });
  };
  const toggleMode = (m) => {
    const has = form.meetModes.includes(m);
    setForm({ ...form, meetModes: has ? form.meetModes.filter((x) => x !== m) : [...form.meetModes, m] });
  };
  const addCourse = () => setForm({ ...form, courses: [...form.courses, { ...blankCourse }] });
  const removeCourse = (i) => setForm({ ...form, courses: form.courses.filter((_, j) => j !== i) });

  async function save(e) {
    e.preventDefault();
    setMsg({ text: '', bad: false });
    const courses = form.courses.filter((c) => c.code.trim());
    const price = Number(form.sessionPrice);
    const minutes = Number(form.sessionMinutes);
    if (!courses.length) return setMsg({ text: 'Add at least one course you can teach.', bad: true });
    if (!price || price < 1) return setMsg({ text: 'Set your price per session in GHS.', bad: true });
    if (!minutes || minutes < 15 || minutes > 240) return setMsg({ text: 'Session length must be between 15 and 240 minutes.', bad: true });
    if (!form.meetModes.length) return setMsg({ text: 'Choose online, on campus, or both.', bad: true });
    if (form.meetModes.includes('campus') && !form.campusSpot.trim()) return setMsg({ text: 'Say where on campus you meet learners.', bad: true });
    setBusy('save');
    try {
      await api('/tutors/me', {
        method: 'PUT',
        body: { ...form, sessionPrice: price, sessionMinutes: minutes, courses: courses.map((c) => ({ ...c, title: c.title.trim() })) },
      });
      setMsg({ text: 'Profile saved.', bad: false });
    } catch (err) {
      setMsg({ text: err.message, bad: true });
    } finally {
      setBusy('');
    }
  }

  async function sendFile(kind, file) {
    if (!file) return;
    setMsg({ text: '', bad: false });
    setBusy(kind);
    try {
      if (kind === 'photo') {
        const d = await upload('/uploads/photo', 'photo', file);
        setUser(d.user);
        setMsg({ text: 'Photo updated.', bad: false });
      } else {
        const d = await upload('/uploads/transcript', 'transcript', file);
        setTranscript(d.transcript);
        setMsg({ text: 'Transcript uploaded. Only the PTP admin can see it.', bad: false });
      }
    } catch (err) {
      setMsg({ text: err.message, bad: true });
    } finally {
      setBusy('');
    }
  }

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Edit profile</h1><p className="sub">{verified ? 'Approved · learners can see this profile.' : 'Not approved yet · learners can’t see you until PTP approves.'}</p></div>
        <Link to="/tutor" className="btn line sm">Back to dashboard</Link>
      </div>

      <div className="two">
        <form className="panel pad" onSubmit={save} noValidate>
          <h2>Courses you can teach</h2>
          <p className="sub">Only courses where you got an A or B+. PTP checks these against your transcript.</p>
          <div className="course-rows">
            {form.courses.map((c, i) => (
              <div key={i} className="course-row">
                <input aria-label="Course code" placeholder="DCIT 201" value={c.code} onChange={setCourse(i, 'code')} />
                <input aria-label="Course title" placeholder="Programming I" value={c.title} onChange={setCourse(i, 'title')} />
                <select aria-label="Grade" value={c.grade} onChange={setCourse(i, 'grade')}>
                  {GRADES.map((g) => <option key={g}>{g}</option>)}
                </select>
                <button type="button" className="btn line sm" aria-label="Remove course" onClick={() => removeCourse(i)} disabled={form.courses.length === 1}>✕</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn line sm" onClick={addCourse}>+ Add course</button>

          <h2 style={{ marginTop: 24 }}>Price and sessions</h2>
          <div className="row2">
            <div>
              <label htmlFor="price">Price per session (GHS)</label>
              <input id="price" type="number" min="1" step="1" value={form.sessionPrice} onChange={set('sessionPrice')} />
            </div>
            <div>
              <label htmlFor="mins">Session length (minutes)</label>
              <input id="mins" type="number" min="15" max="240" step="15" value={form.sessionMinutes} onChange={set('sessionMinutes')} />
            </div>
          </div>
          <label htmlFor="avail">When you're usually free</label>
          <input id="avail" placeholder="e.g. Mon, Wed 16:00–19:00" value={form.availability} onChange={set('availability')} />
          <label>How you meet learners</label>
          <div className="mode-checks">
            <label className="check"><input type="checkbox" checked={form.meetModes.includes('online')} onChange={() => toggleMode('online')} /> 💻 Online (video call)</label>
            <label className="check"><input type="checkbox" checked={form.meetModes.includes('campus')} onChange={() => toggleMode('campus')} /> 📍 On campus, in person</label>
          </div>
          {form.meetModes.includes('campus') && <>
            <label htmlFor="spot">Where on campus?</label>
            <input id="spot" maxLength={100} placeholder="e.g. Balme Library, ground floor" value={form.campusSpot} onChange={set('campusSpot')} />
          </>}
          <label htmlFor="net">MoMo network PTP pays you on</label>
          <select id="net" value={form.momoNetwork} onChange={set('momoNetwork')}>
            {NETWORKS.map((n) => <option key={n}>{n}</option>)}
          </select>
          <p className="hint">Paid to {user?.phone || 'the number on your account'}.</p>

          <label htmlFor="bio">About you</label>
          <textarea id="bio" rows="4" maxLength={1000} placeholder="Your level, how you teach, what learners should bring." value={form.bio} onChange={set('bio')} />

          <p className={msg.bad ? 'err' : 'ok-msg'} role="status">{msg.text}</p>
          <button className="btn" disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : 'Save profile'}</button>
        </form>

        <aside style={{ display: 'grid', gap: 16 }}>
          <div className="panel pad">
            <h3>Profile photo</h3>
            <p className="sub">Learners see this. JPG, PNG or WebP, under 2 MB.</p>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 12 }}>
              <Avatar user={user} size={64} />
              <button type="button" className="btn line sm" disabled={busy === 'photo'} onClick={() => photoInput.current.click()}>
                {busy === 'photo' ? 'Uploading…' : user?.photo ? 'Change photo' : 'Upload photo'}
              </button>
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => sendFile('photo', e.target.files[0])} />
            </div>
          </div>

          <div className="panel pad">
            <h3>Transcript</h3>
            <p className="sub">Only the PTP admin sees this. PDF, JPG or PNG, under 5 MB. Save your profile first.</p>
            <p style={{ marginTop: 12 }}>
              {transcript?.originalName
                ? <><span className="badge b-ok">Uploaded</span> <span className="note">{transcript.originalName} · {day(transcript.uploadedAt)}</span></>
                : <span className="badge b-pay">Not uploaded</span>}
            </p>
            <button type="button" className="btn line sm" style={{ marginTop: 12 }} disabled={busy === 'transcript'} onClick={() => transcriptInput.current.click()}>
              {busy === 'transcript' ? 'Uploading…' : transcript?.originalName ? 'Replace transcript' : 'Upload transcript'}
            </button>
            <input ref={transcriptInput} type="file" accept="application/pdf,image/jpeg,image/png" hidden onChange={(e) => sendFile('transcript', e.target.files[0])} />
          </div>
        </aside>
      </div>
    </div></main>
  );
}
