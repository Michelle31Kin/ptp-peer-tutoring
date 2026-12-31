import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api.js';
import VideoTour from './VideoTour.jsx';

// Short welcome tour, shown once per account after the first log in.
// Settings has a button to show it again.
const STEPS = {
  learner: [
    ['Find a tutor', 'Search by course code, like DCIT 201. Every tutor got an A or B+ in that course, and PTP has checked their transcript.'],
    ['Book and pay by MoMo', 'Pick a time, then send the amount to PTP’s MoMo number and enter the transaction ID. PTP confirms the payment, usually within a few hours.'],
    ['Join the session room', 'At session time, open the room from My bookings. It starts and ends by itself at the booked time: join the video call or meet at the place you chose.'],
    ['Chat and rate', 'Message your tutor any time from Messages. After the session, rate it to help other students choose.'],
  ],
  tutor: [
    ['Set up your profile', 'Add the courses you got an A or B+ in, your price per session and when you’re free.'],
    ['Upload your transcript', 'Only the PTP admin sees it. Once they approve you, learners can find and book you.'],
    ['Teach in the session room', 'Your confirmed sessions are under Sessions. Each one starts and ends by itself at the booked time; just join the call or meet the learner.'],
    ['Get paid', 'PTP pays you 70% of each completed session on MoMo, plus 5% extra when your rating is 4.5 or higher. Track it under Earnings.'],
  ],
  admin: [
    ['Approve tutors', 'Under Tutors, open each transcript and check the grades match. Approve or reject.'],
    ['Confirm payments', 'Under Payments, find each transaction ID in PTP’s MoMo messages, check the amount, then confirm.'],
    ['Pay tutors', 'Payouts shows what each tutor is owed. Send it by MoMo, then press Mark paid.'],
    ['Keep an eye on things', 'Bookings and Users show everything on PTP Learn. Messages lets you contact anyone.'],
  ],
};
const START = { learner: ['/tutors', 'Find a tutor'], tutor: ['/tutor/profile', 'Set up my profile'], admin: ['/admin', 'Go to overview'] };


export default function Tutorial() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [firstTime, setFirstTime] = useState(false);
  const card = useRef(null);
  const steps = STEPS[user?.role] || [];

  useEffect(() => {
    if (!user) return setOpen(false);
    // Shows by itself only for brand-new accounts (the server remembers, so it won't show again on another browser or phone).
    if (user.tourPending) { setStep(0); setFirstTime(true); setOpen(true); }
    const again = () => { setStep(0); setFirstTime(false); setOpen(true); };
    window.addEventListener('ptp:tour', again);
    return () => window.removeEventListener('ptp:tour', again);
  }, [user]);

  useEffect(() => {
    if (!open) return;
    card.current?.focus();
    const onKey = (e) => e.key === 'Escape' && finish();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function finish(go) {
    if (user.tourPending) {
      api('/account/tour-done', { method: 'PATCH' }).catch(() => {});
      setUser?.({ ...user, tourPending: false });
    }
    setOpen(false);
    if (go) navigate(go);
  }

  if (!open || !steps.length) return null;
  // Learners and tutors get the video-style walkthrough; the admin keeps the short cards.
  if (user.role === 'learner' || user.role === 'tutor') {
    return <VideoTour firstTime={firstTime} role={user.role} name={user.name?.split(' ')[0]} onClose={() => finish()} onDone={() => finish(START[user.role][0])} />;
  }
  const [title, text] = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="tour-backdrop" onClick={(e) => e.target === e.currentTarget && finish()}>
      <div className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} ref={card}>
        {step === 0 && <p className="tour-hello">Welcome to PTP Learn, {user.name?.split(' ')[0]}</p>}
        <div className="tour-step">
          <span className="tour-num">{String(step + 1).padStart(2, '0')}</span>
          <div>
            <h2 id="tour-title">{title}</h2>
            <p>{text}</p>
          </div>
        </div>
        <div className="tour-dots" aria-hidden="true">
          {steps.map((_, i) => <span key={i} className={i === step ? 'on' : ''} />)}
        </div>
        <div className="tour-actions">
          <button type="button" className="tour-skip" onClick={() => finish()}>Skip</button>
          <span style={{ flex: 1 }} />
          {step > 0 && <button type="button" className="btn line sm" onClick={() => setStep(step - 1)}>Back</button>}
          {last
            ? <button type="button" className="btn sm" onClick={() => finish(START[user.role][0])}>{START[user.role][1]}</button>
            : <button type="button" className="btn sm" onClick={() => setStep(step + 1)}>Next</button>}
        </div>
        <p className="note" style={{ marginTop: 10 }}>Step {step + 1} of {steps.length}</p>
      </div>
    </div>
  );
}
