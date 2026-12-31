import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Avatar from '../components/Avatar.jsx';
import { play } from '../components/Transitions.jsx';
import { ghs, day } from './tutorShared.js';

const pct = (x) => Math.round(x * 100) + '%';

export default function AdminPayouts() {
  const [sum, setSum] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => Promise.all([
    api('/payouts/summary').then(setSum),
    api('/payouts/history').then((d) => setHistory(d.payouts ?? [])),
  ]).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function pay(r) {
    const txn = window.prompt(
      `Send ${ghs(r.total)} to ${r.tutor.name} on ${r.momoNetwork || 'MoMo'} (${r.tutor.phone || 'no number'}).\n\nAfter sending, paste the transaction ID from PTP's SMS (optional), then press OK to record it.`, '');
    if (txn === null) return;
    setBusy(r.tutor._id);
    setError('');
    try {
      await api('/payouts', { method: 'POST', body: { tutorId: r.tutor._id, transactionId: txn } });
      const initials = r.tutor.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      await play('pay', { from: 'PTP', to: initials, amount: ghs(r.total), label: `Paid to ${r.tutor.name.split(' ')[0]}`, sound: true });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  const rules = sum?.rules;
  const totalOwed = (sum?.rows || []).reduce((s, r) => s + r.total, 0);

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Tutor payouts</h1>
          <p className="sub">{rules ? `Tutors get ${pct(rules.tutorShare)} of each completed session, plus ${pct(rules.ratingBonus)} at a rating of ${rules.bonusMinRating} or higher.` : 'Loading…'} Send the money by MoMo, then record it here.</p>
        </div>
        <div className="num"><p className="note">Owed in total</p><p className="price" style={{ fontSize: 24 }}>{ghs(totalOwed)}</p></div>
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Tutor</th><th>Sessions</th><th>Rating</th><th className="num">Collected</th><th className="num">Share + bonus</th><th className="num">Owed now</th><th></th></tr></thead>
          <tbody>
            {!sum && <tr><td colSpan="7" className="empty">Loading…</td></tr>}
            {sum && sum.rows.length === 0 && <tr><td colSpan="7" className="empty">No tutor is owed anything right now.</td></tr>}
            {(sum?.rows || []).map((r) => (
              <tr key={r.tutor._id}>
                <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar user={r.tutor} /><div><b>{r.tutor.name}</b><div className="note mono">{r.tutor.phone} · {r.momoNetwork}</div></div></div></td>
                <td>{r.sessions}</td>
                <td>{r.ratingCount ? Number(r.ratingAvg).toFixed(1) : '–'}</td>
                <td className="num">{ghs(r.collected)}</td>
                <td className="num">{ghs(r.share)} + {ghs(r.bonus)}</td>
                <td className="num"><b>{ghs(r.total)}</b></td>
                <td className="num"><button className="btn sm" disabled={busy === r.tutor._id} onClick={() => pay(r)}>Mark paid</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ margin: '24px 0 10px' }}>Payout history</h2>
      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Date</th><th>Tutor</th><th>Sessions</th><th className="num">Total sent</th><th>MoMo</th><th>Transaction ID</th></tr></thead>
          <tbody>
            {history.length === 0 && <tr><td colSpan="6" className="empty">No payouts yet.</td></tr>}
            {history.map((p) => (
              <tr key={p._id}>
                <td>{day(p.createdAt)}</td>
                <td>{p.tutor?.name}</td>
                <td>{p.sessions}</td>
                <td className="num"><b>{ghs(p.total)}</b></td>
                <td className="mono">{p.momoNumber} · {p.momoNetwork}</td>
                <td className="mono">{p.transactionId || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
