import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { play, coinSound } from '../components/Transitions.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const ref = (id) => 'PTP-' + String(id).slice(-6).toUpperCase();
const when = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

export default function AdminPayments() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () =>
    api('/admin/payments').then((d) => setList(d.bookings ?? [])).catch((err) => setError(err.message));
  const [fresh, setFresh] = useState(0); // how many new payments came in while you were here
  useEffect(() => { load(); }, []);

  // Check for new payments every 20 seconds (only while this tab is open and visible).
  useEffect(() => {
    let known = null;
    const check = async () => {
      if (document.hidden) return;
      try {
        const d = await api('/admin/payments');
        const now = d.bookings ?? [];
        if (known) {
          const added = now.filter((b) => !known.has(b._id)).length;
          if (added) { setFresh((n) => n + added); coinSound(); }
        }
        known = new Set(now.map((b) => b._id));
        setList(now);
      } catch { /* try again next time */ }
    };
    check();
    const t = setInterval(check, 20000);
    return () => clearInterval(t);
  }, []);

  async function act(b, action) {
    const msg = action === 'confirm'
      ? `Confirm ${ghs(b.amountDue ?? b.amount)} from ${b.learner?.name}? Only do this if transaction ${b.momo?.transactionId} is in PTP's MoMo messages.`
      : `Reject this payment? ${b.learner?.name}'s booking goes back to "Awaiting payment".`;
    if (!window.confirm(msg)) return;
    setBusy(b._id);
    setError('');
    try {
      await api(`/admin/payments/${b._id}/${action}`, { method: 'PATCH' });
      if (action === 'confirm') {
        const initials = (b.learner?.name || 'L').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
        await play('pay', { from: initials, to: 'PTP', amount: ghs(b.amountDue ?? b.amount), label: 'Payment confirmed', sound: true });
      }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Payments to confirm</h1>
          <p className="sub">Find each transaction ID in PTP's MoMo messages, check the amount, then confirm.</p>
        </div>
      </div>
      {fresh > 0 && (
        <p className="ok-msg new-pay" role="status">
          {fresh} new payment{fresh === 1 ? '' : 's'} to confirm
          <button type="button" className="tour-skip" onClick={() => setFresh(0)}>Dismiss</button>
        </p>
      )}
      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead>
            <tr><th>Ref</th><th>Submitted</th><th>Learner</th><th>Paid from</th><th>Transaction ID</th><th className="num">Amount</th><th>Session</th><th></th></tr>
          </thead>
          <tbody>
            {list === null && <tr><td colSpan="8" className="empty">Loading…</td></tr>}
            {list && list.length === 0 && <tr><td colSpan="8" className="empty">No payments waiting. You're all caught up.</td></tr>}
            {(list || []).map((b) => (
              <tr key={b._id}>
                <td><span className="mono">{ref(b._id)}</span></td>
                <td>{when(b.momo?.submittedAt)}</td>
                <td>{b.learner?.name}<div className="note">{b.learner?.phone}</div></td>
                <td><span className="mono">{b.momo?.senderNumber}</span></td>
                <td><b className="mono">{b.momo?.transactionId}</b></td>
                <td className="num"><b>{ghs(b.amountDue ?? b.amount)}</b></td>
                <td><span className="tag">{b.course}</span> {b.tutor?.name}<div className="note">{when(b.scheduledAt)}</div></td>
                <td className="num actions">
                  <button className="btn sm badb" disabled={busy === b._id} onClick={() => act(b, 'reject')}>Reject</button>
                  <button className="btn sm okb" disabled={busy === b._id} onClick={() => act(b, 'confirm')}>Confirm</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
