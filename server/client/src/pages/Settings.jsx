import { useRef, useState } from 'react';
import { api, upload } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import { seasonsOn, setSeasonsOn } from '../seasons.js';
import NotifyCard from '../components/NotifyCard.jsx';

export default function Settings() {
  const { user, setUser } = useAuth();
  const [info, setInfo] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState('');
  const photoInput = useRef(null);
  const [seasonal, setSeasonal] = useState(seasonsOn());

  const say = (box, text, bad = false) => setMsg({ [box]: { text, bad } });
  const Msg = ({ box }) => <p className={msg[box]?.bad ? 'err' : 'ok-msg'} role="status">{msg[box]?.text}</p>;

  async function saveInfo(e) {
    e.preventDefault();
    if (!info.name.trim()) return say('info', 'Enter your name.', true);
    setBusy('info');
    try {
      const d = await api('/account', { method: 'PATCH', body: info });
      setUser(d.user);
      say('info', 'Saved.');
    } catch (err) {
      say('info', err.message, true);
    } finally {
      setBusy('');
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (pw.next.length < 8) return say('pw', 'New password must be at least 8 characters.', true);
    if (pw.next !== pw.again) return say('pw', "The new passwords don't match.", true);
    setBusy('pw');
    try {
      await api('/account/password', { method: 'PATCH', body: { currentPassword: pw.current, newPassword: pw.next } });
      setPw({ current: '', next: '', again: '' });
      say('pw', 'Password changed.');
    } catch (err) {
      say('pw', err.message, true);
    } finally {
      setBusy('');
    }
  }

  async function sendPhoto(file) {
    if (!file) return;
    setBusy('photo');
    try {
      const d = await upload('/uploads/photo', 'photo', file);
      setUser(d.user);
      say('photo', 'Photo updated.');
    } catch (err) {
      say('photo', err.message, true);
    } finally {
      setBusy('');
    }
  }

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>Account settings</h1><p className="sub">{user?.email} · {user?.role}</p></div></div>
      <div className="settings">
        <section className="panel pad">
          <h2>Profile photo</h2>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 12 }}>
            <Avatar user={user} size={64} />
            <button type="button" className="btn line sm" disabled={busy === 'photo'} onClick={() => photoInput.current.click()}>
              {busy === 'photo' ? 'Uploading…' : user?.photo ? 'Change photo' : 'Upload photo'}
            </button>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => sendPhoto(e.target.files[0])} />
          </div>
          <p className="hint">JPG, PNG or WebP, under 2 MB.</p>
          <Msg box="photo" />
        </section>

        <form className="panel pad" onSubmit={saveInfo} noValidate>
          <h2>Your details</h2>
          <label htmlFor="name">Full name</label>
          <input id="name" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
          <label htmlFor="email">University email</label>
          <input id="email" value={user?.email || ''} disabled />
          <label htmlFor="phone">MoMo number</label>
          <input id="phone" type="tel" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
          <Msg box="info" />
          <button className="btn" disabled={busy === 'info'}>{busy === 'info' ? 'Saving…' : 'Save details'}</button>
        </form>

        <NotifyCard />

        <section className="panel pad">
          <h2>Seasonal looks</h2>
          <p className="sub">PTP dresses up for Christmas, New Year, Independence Day and other holidays.</p>
          <label className="check" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontWeight: 400 }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={seasonal} onChange={(e) => { setSeasonal(e.target.checked); setSeasonsOn(e.target.checked); }} />
            Show seasonal looks
          </label>
        </section>

        <section className="panel pad">
          <h2>Tutorial</h2>
          <p className="sub">The short walkthrough you saw when you first logged in.</p>
          <button type="button" className="btn line sm" style={{ marginTop: 12 }} onClick={() => window.dispatchEvent(new Event('ptp:tour'))}>Show the tutorial again</button>
        </section>

        <form className="panel pad" onSubmit={savePassword} noValidate>
          <h2>Change password</h2>
          <label htmlFor="cur">Current password</label>
          <PasswordInput id="cur" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <label htmlFor="new">New password</label>
          <PasswordInput id="new" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          <label htmlFor="again">New password again</label>
          <PasswordInput id="again" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
          <Msg box="pw" />
          <button className="btn" disabled={busy === 'pw'}>{busy === 'pw' ? 'Changing…' : 'Change password'}</button>
        </form>
      </div>
    </div></main>
  );
}
