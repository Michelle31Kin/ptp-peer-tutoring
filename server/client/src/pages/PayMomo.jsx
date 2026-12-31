import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { play } from '../components/Transitions.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
// 0245550100 -> 024 555 0100
const spaced = (n = '') => String(n).replace(/\s+/g, '').replace(/^(\d{3})(\d{3})(\d+)$/, '$1 $2 $3');

function CopyRow({ label, value, shown }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(String(value).replace(/\s+/g, '')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="pay-row">
      <span>{label}</span>
      <span className="pay-val">
        <b className="mono">{shown ?? value}</b>
        <button type="button" className="copy" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </span>
    </div>
  );
}

export default function PayMomo() {
  const { id } = useParams();
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [txn, setTxn] = useState('');
  const [from, setFrom] = useState(user?.phone || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/bookings/${id}/pay-info`).then(setInfo).catch((err) => setLoadError(err.message));
  }, [id]);

  if (loadError) return (
    <main><div className="wrap">
      <div className="panel pad"><h1>Booking not found</h1><p className="sub">{loadError}</p>
        <Link to="/bookings" className="btn line sm" style={{ marginTop: 14 }}>Go to my bookings</Link></div>
    </div></main>
  );
  if (!info) return <main><div className="wrap"><p className="sub">Loading…</p></div></main>;

  async function submit(e) {
    e.preventDefault();
    setError('');
    const clean = txn.replace(/\s+/g, '');
    if (!/^\d{10,12}$/.test(clean)) return setError('Enter the 10 to 12 digit transaction ID from your MoMo SMS.');
    if (!from.trim()) return setError('Enter the number you paid from.');
    setBusy(true);
    try {
      await api(`/bookings/${id}/pay`, { method: 'PATCH', body: { transactionId: clean, senderNumber: from.trim() } });
      await play('pay', { from: 'You', to: 'PTP', amount: ghs(info.amount), label: 'Payment sent to PTP', sound: true });
      setInfo({ ...info, status: 'awaiting_confirmation' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <div className="head">
      <div><h1>Pay by MoMo</h1><p className="sub"><span className="mono">{info.reference}</span> · session with {info.tutorName}</p></div>
    </div>
  );

  // Already paid: show where the booking stands instead of the form.
  if (info.status !== 'pending_payment') {
    const msg = {
      awaiting_confirmation: ['Payment submitted', 'PTP is checking your payment against its MoMo messages. This usually takes a few hours. Your booking is confirmed once it matches.'],
      confirmed: ['Confirmed', info.amount === 0 ? 'Your PTP credit covered this session, so there is nothing to pay. It is booked.' : 'Your session is booked. You can find it in My bookings.'],
      completed: ['Session completed', 'This session has already taken place.'],
      cancelled: ['Booking cancelled', 'This booking was cancelled, so there is nothing to pay.'],
    }[info.status] || ['Booking updated', ''];
    return (
      <main><div className="wrap">
        {header}
        <div className="panel pad done-box">
          <span className={`badge ${info.status === 'cancelled' ? 'b-x' : info.status === 'awaiting_confirmation' ? 'b-chk' : 'b-ok'}`}>{msg[0]}</span>
          <h2 style={{ marginTop: 12 }}>{ghs(info.amount)} · {info.reference}</h2>
          <p className="sub" style={{ maxWidth: 560 }}>{msg[1]}</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            <Link to="/bookings" className="btn">Go to my bookings</Link>
            <Link to="/dashboard" className="btn line">Dashboard</Link>
          </div>
        </div>
      </div></main>
    );
  }

  return (
    <main><div className="wrap">
      {header}
      <div className="pay-grid">
        <section className="pay-card">
          <p>Send exactly</p>
          <p className="pay-amount">{ghs(info.amount)}</p>
          {info.creditUsed > 0 && <p className="note" style={{ color: '#9CA3AF', marginTop: -8, marginBottom: 12 }}>{ghs(info.price)} session − {ghs(info.creditUsed)} PTP credit</p>}
          <div className="pay-row"><span>To</span><b>{info.payTo}</b></div>
          {info.momoNumber
            ? <CopyRow label="MoMo number" value={info.momoNumber} shown={spaced(info.momoNumber)} />
            : <div className="pay-row"><span>MoMo number</span><b>Not set up yet</b></div>}
          <div className="pay-row"><span>Network</span><b>{info.network}</b></div>
          <CopyRow label="Reference" value={info.reference} />
          <ol>
            <li>Open your MoMo menu or app and send to the number above.</li>
            <li>Use <b>{info.reference}</b> as the reference.</li>
            <li>Copy the transaction ID from the confirmation SMS.</li>
          </ol>
        </section>

        <form className="panel pad" onSubmit={submit} noValidate>
          <h2>Confirm your payment</h2>
          <p className="sub">PTP checks this against its MoMo messages, usually within a few hours.</p>
          <label htmlFor="txn">Transaction ID</label>
          <input id="txn" className="mono" inputMode="numeric" placeholder="10 to 12 digits" value={txn} onChange={(e) => setTxn(e.target.value)} />
          <label htmlFor="from">Number you paid from</label>
          <input id="from" type="tel" value={from} onChange={(e) => setFrom(e.target.value)} />
          <p className="err" role="alert">{error}</p>
          <button className="btn full" disabled={busy}>{busy ? 'Submitting…' : 'Submit payment'}</button>
        </form>
      </div>
    </div></main>
  );
}
