import { useEffect, useState } from 'react';
import { pushState, turnOnPush, turnOffPush } from '../push.js';

// "Turn on notifications" — in Settings (full) and as a small banner on session pages (compact).
export default function NotifyCard({ compact = false }) {
  const [state, setState] = useState('loading');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(() => { try { return compact && sessionStorage.getItem('ptp_notify_hide') === '1'; } catch { return false; } });

  useEffect(() => { pushState().then(setState).catch(() => setState('unsupported')); }, []);

  async function on() {
    setBusy(true); setMsg('');
    try { await turnOnPush(); setState('on'); setMsg('Done! You should get a test notification now.'); }
    catch (err) { setMsg(err.message); setState(await pushState().catch(() => 'off')); }
    finally { setBusy(false); }
  }
  async function off() {
    setBusy(true);
    try { await turnOffPush(); setState('off'); setMsg('Notifications are off on this device.'); } finally { setBusy(false); }
  }

  if (compact && (hidden || ['on', 'loading', 'unsupported'].includes(state))) return null;

  const why = 'Get an alert 10 minutes before each session and when the time is up, even when PTP isn’t open.';
  if (compact) {
    return (
      <div className="notify-banner panel">
        <span aria-hidden="true">🔔</span>
        <div className="grow">
          <b>Turn on session alerts</b>
          <p className="note">{state === 'homescreen' ? 'On iPhone: tap Share, then “Add to Home Screen”, open PTP from there and turn alerts on.' : state === 'blocked' ? 'Alerts are blocked. Allow notifications for this site in your browser settings.' : why}</p>
          {msg && <p className="err" role="status">{msg}</p>}
        </div>
        {state === 'off' && <button className="btn sm" disabled={busy} onClick={on}>{busy ? 'Turning on…' : 'Turn on'}</button>}
        <button type="button" className="tour-skip" aria-label="Hide" onClick={() => { setHidden(true); try { sessionStorage.setItem('ptp_notify_hide', '1'); } catch { /* ignore */ } }}>✕</button>
      </div>
    );
  }

  return (
    <section className="panel pad">
      <h2>Notifications</h2>
      <p className="sub">{why}</p>
      {state === 'homescreen' && (
        <ol className="sub" style={{ margin: '10px 0 0 18px' }}>
          <li>In Safari, tap the <b>Share</b> button.</li>
          <li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          <li>Open <b>PTP Learn</b> from your Home Screen and come back here to turn notifications on.</li>
        </ol>
      )}
      {state === 'blocked' && <p className="err" style={{ marginTop: 10 }}>Notifications are blocked for this site. Allow them in your browser or phone settings, then reload.</p>}
      {state === 'unsupported' && <p className="note" style={{ marginTop: 10 }}>This browser can’t show notifications. Try Chrome, Edge or Firefox.</p>}
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        {state === 'off' && <button className="btn sm" disabled={busy} onClick={on}>{busy ? 'Turning on…' : 'Turn on notifications'}</button>}
        {state === 'on' && <><span className="ok-msg">✓ On for this device</span><button className="btn line sm" disabled={busy} onClick={off}>Turn off</button></>}
      </div>
      {msg && <p className={state === 'on' ? 'ok-msg' : 'note'} role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </section>
  );
}
