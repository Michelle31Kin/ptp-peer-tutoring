import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// A video-style walkthrough for new learners and tutors: animated screens with captions,
// a play/pause button, chapters and a progress bar. It's drawn with HTML (no video file),
// so it always matches the app and stays light.
// Each scene is a function of t (seconds into that scene), so pause and seeking just work.

const W = 640, H = 360;
const SPEED = 2; // plays 2× faster than the scenes are timed // the "screen" is drawn at this size, then scaled to fit

// ---------- small helpers ----------
const after = (t, at) => t >= at; // show from this second on
const typed = (t, at, text, cps = 12) => text.slice(0, Math.max(0, Math.floor((t - at) * cps))); // typing effect
const ease = (p) => (p < 0 ? 0 : p > 1 ? 1 : p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const fade = (t, at, d = 0.4) => ({ opacity: ease((t - at) / d), transform: `translateY(${(1 - ease((t - at) / d)) * 8}px)` });

// Mouse pointer moving through points: [second, x, y, click?]
function Cursor({ t, path }) {
  let x = path[0][1], y = path[0][2], click = false;
  for (let i = 1; i < path.length; i++) {
    const [t0, x0, y0] = path[i - 1], [t1, x1, y1, c] = path[i];
    if (t >= t1) { x = x1; y = y1; if (c && t - t1 < 0.25) click = true; continue; }
    if (t > t0) { const p = ease((t - t0) / (t1 - t0)); x = x0 + (x1 - x0) * p; y = y0 + (y1 - y0) * p; }
    break;
  }
  return (
    <div className="vt-cursor" style={{ left: x, top: y }}>
      {click && <span className="vt-click" />}
      <svg width="18" height="18" viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1 3.5 7.5-3 1.4-3.5-7.6L4 20z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" /></svg>
    </div>
  );
}

const Btn = ({ children, on, amber, line, style }) => (
  <span className={`vt-btn${amber ? ' amber' : ''}${line ? ' line' : ''}${on ? ' press' : ''}`} style={style}>{children}</span>
);
const Field = ({ label, value, focus, style }) => (
  <div className="vt-field" style={style}>
    <span className="vt-label">{label}</span>
    <span className={`vt-input${focus ? ' focus' : ''}`}>{value}{focus && <i className="vt-caret" />}</span>
  </div>
);
const Avatar = ({ text, c = '#2563EB', size = 34 }) => <span className="vt-av" style={{ background: c, width: size, height: size, fontSize: size * 0.38 }}>{text}</span>;
const Stars = ({ n, size = 13 }) => <span className="vt-stars" style={{ fontSize: size }}>{'★★★★★'.slice(0, n)}<span>{'★★★★★'.slice(n)}</span></span>;

// The app's frame: side menu on the left, page on the right.
function Frame({ active, role = 'learner', children }) {
  const links = role === 'tutor' ? ['Home', 'Sessions', 'Earnings', 'Messages', 'Profile', 'Complaints'] : ['Home', 'Find tutors', 'Bookings', 'Messages', 'Complaints'];
  return (
    <div className="vt-frame">
      <div className="vt-side">
        <div className="vt-logo">PTP<span>LEARN</span></div>
        {links.map((l) => <div key={l} className={`vt-link${l === active ? ' on' : ''}`}>{l}</div>)}
      </div>
      <div className="vt-page">{children}</div>
    </div>
  );
}

// ---------- learner scenes ----------
const L = [
  { title: 'Welcome', len: 4, caption: 'Welcome to PTP Learn! Let’s show you around.',
    draw: (t) => (
      <div className="vt-center">
        <div className="vt-big-logo" style={fade(t, 0.2, 0.6)}>PTP<span>LEARN</span></div>
        <p style={fade(t, 1.2)}>Learn it from someone who just passed it.</p>
      </div>
    ) },
  { title: 'Find a tutor', len: 18, caption: 'Start by searching for the course you need help with, using its course code, like DCIT 201. Every tutor you see got an A or a B plus in that exact course, and PTP has checked their transcript, so you know they really know it.',
    draw: (t) => {
      const q = typed(t, 2, 'DCIT 201', 8);
      return (
        <Frame active="Find tutors">
          <h3>Find a tutor</h3>
          <Field label="Course code" value={q || <span className="vt-ph">e.g. DCIT 201</span>} focus={after(t, 1.5) && t < 4.5} />
          {after(t, 5) && [['Kwame Asante', 'KA', 5, 'GHS 25', '#2563EB'], ['Efua Mensah', 'EM', 4, 'GHS 20', '#0EA5E9'], ['Yaw Boateng', 'YB', 5, 'GHS 30', '#1D4ED8']].map(([n, i, s, p, c], k) => (
            <div key={n} className={`vt-row${after(t, 11) && k === 0 ? ' hover' : ''}`} style={fade(t, 5 + k * 0.4)}>
              <Avatar text={i} c={c} /><span className="grow"><b>{n}</b><small>DCIT 201 · A</small></span><Stars n={s} /><b className="vt-price">{p}</b>
            </div>
          ))}
          <Cursor t={t} path={[[0, 560, 300], [1.4, 300, 92, true], [9, 300, 92], [11, 330, 168], [12.5, 330, 168, true]]} />
        </Frame>
      );
    } },
  { title: 'Their profile', len: 16, caption: 'Tap a tutor to open their profile. You can see their star rating, their price per session, and reviews from other students. You can also see how they meet: online by video call, on campus in person, or both.',
    draw: (t) => (
      <Frame active="Find tutors">
        <div className="vt-prof" style={fade(t, 0)}>
          <Avatar text="KA" size={54} />
          <div><h3 style={{ margin: 0 }}>Kwame Asante</h3><small>Level 300 · Computer Science</small><div><Stars n={5} /> <small>4.8 · 21 reviews</small></div></div>
        </div>
        <div className="vt-two">
          <div className="vt-card" style={fade(t, 1.5)}><small>About</small><p>I explain recursion and data structures with drawings first, code second.</p>
            {after(t, 6) && <div className="vt-review" style={fade(t, 6)}><Stars n={5} size={11} /> “Finally understood linked lists.” <small>— Esi</small></div>}
          </div>
          <div className="vt-card" style={fade(t, 2.5)}>
            <b className="vt-amount">GHS 25.00</b><small>60 minutes</small>
            <small style={{ marginTop: 8 }}>How you can meet</small>
            <div className={`vt-mode${after(t, 8) && t < 11 ? ' glow' : ''}`}>Online · video call</div>
            <div className={`vt-mode${after(t, 9) && t < 11 ? ' glow' : ''}`}>On campus · Balme Library</div>
            <Btn on={after(t, 13) && t < 13.4} style={{ marginTop: 8 }}>Book a session</Btn>
          </div>
        </div>
        <Cursor t={t} path={[[0, 330, 168], [7.5, 520, 196], [10, 520, 216], [12.6, 515, 262, true]]} />
      </Frame>
    ) },
  { title: 'Book', len: 18, caption: 'When you’re ready, press Book. Pick the course, a day and a time that suits you, and choose whether to meet online or on campus. The session lasts the time shown, at the price shown. If you have any PTP credit, it comes off automatically.',
    draw: (t) => (
      <Frame active="Find tutors">
        <h3>Book Kwame</h3>
        <div className="vt-two">
          <div>
            <Field label="Course" value="DCIT 201" />
            <div className="vt-two tight"><Field label="Date" value={after(t, 3) ? 'Fri 9 Jan' : ''} focus={t > 2 && t < 3.5} /><Field label="Time" value={after(t, 5) ? '16:00' : ''} focus={t > 4 && t < 5.5} /></div>
            <span className="vt-label">How do you want to meet?</span>
            <div className="vt-two tight"><div className={`vt-opt${t < 8 ? ' on' : ''}`}>Online</div><div className={`vt-opt${after(t, 8) ? ' on' : ''}`}>On campus</div></div>
          </div>
          <div className="vt-card">
            <div className="vt-line"><span>Session</span><span>GHS 25.00</span></div>
            <div className="vt-line" style={fade(t, 10)}><span>Your PTP credit</span><span>− GHS 5.00</span></div>
            <div className="vt-line total"><span>You pay</span><b>{after(t, 10) ? 'GHS 20.00' : 'GHS 25.00'}</b></div>
            <Btn on={after(t, 13) && t < 13.4} style={{ marginTop: 10 }}>Book and go to payment</Btn>
          </div>
        </div>
        {after(t, 14) && <div className="vt-ribbon" style={fade(t, 14, 0.5)}>Session booked ✓</div>}
        <Cursor t={t} path={[[0, 515, 262], [2, 150, 158, true], [4, 250, 158, true], [7.6, 250, 214, true], [11.8, 500, 236], [12.8, 500, 236, true]]} />
      </Frame>
    ) },
  { title: 'Pay by MoMo', len: 20, caption: 'Next, pay with Mobile Money. Send the exact amount shown to PTP’s MoMo number, then type in the transaction ID from your MoMo message. PTP checks the payment and confirms your session, usually within a few hours.',
    draw: (t) => (
      <Frame active="Bookings">
        <h3>Pay with MoMo</h3>
        <div className="vt-two">
          <div className="vt-card" style={fade(t, 0.3)}>
            <small>1. Send exactly</small><b className="vt-amount amber">GHS 20.00</b>
            <small>to PTP’s MoMo number</small><b className="mono">024 000 0000</b>
            <small style={{ marginTop: 6 }}>Reference: PTP-86A821</small>
          </div>
          <div>
            <Field label="2. Transaction ID" value={typed(t, 5, '58213467790', 6)} focus={t > 4.5 && t < 7.5} />
            <Btn amber on={after(t, 9) && t < 9.4}>Submit payment</Btn>
            {after(t, 15) && <p className="vt-status" style={fade(t, 15)}><i className="dot chk" /> Payment being checked</p>}
            {after(t, 17.5) && <p className="vt-status" style={fade(t, 17.5)}><i className="dot ok" /> Confirmed by PTP</p>}
          </div>
        </div>
        {after(t, 9.5) && t < 15 && (
          <div className="vt-coin-layer" style={fade(t, 9.5, 0.3)}>
            <Avatar text="You" c="#2563EB" size={44} />
            <span className="vt-coin" style={{ left: `${ease((t - 10.3) / 1.6) * 100}%` }}>₵</span>
            <Avatar text="PTP" c="#111" size={44} />
            <p>{t > 12.2 ? 'Payment sent to PTP ✓' : 'GHS 20.00'}</p>
          </div>
        )}
        <Cursor t={t} path={[[0, 500, 236], [4.2, 470, 120, true], [8, 450, 168], [8.8, 450, 168, true]]} />
      </Frame>
    ) },
  { title: 'The session room', len: 20, caption: 'At session time, open the session room from your bookings. The session starts and ends by itself at the booked time, so there is nothing to press. Just join the video call, or meet your tutor at the place you chose. You already agreed the price when you booked.',
    draw: (t) => {
      const left = t < 6 ? null : Math.max(0, 3600 - Math.floor((t - 6) * 250));
      const mm = left == null ? '' : `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      return (
        <Frame active="Bookings">
          <h3>Session room · DCIT 201 with Kwame</h3>
          <div className="vt-card vt-room">
            <small>Meet in person</small><b>Balme Library, ground floor</b>
            <small style={{ marginTop: 10 }}>{t < 6 ? 'Starts in' : 'In session · time left'}</small>
            <div className="vt-timer">{t < 6 ? `${Math.max(1, 5 - Math.floor(t))} min` : mm}</div>
            {t >= 6 && <div className="vt-progress"><span style={{ width: `${Math.min(100, ((t - 6) / 14) * 100)}%` }} /></div>}
            <small style={{ marginTop: 8 }}>Starts and ends by itself · GHS 25.00 agreed</small>
          </div>
        </Frame>
      );
    } },
  { title: 'Messages and reviews', len: 18, caption: 'You can message your tutor any time, for example to say which topics or past questions you want to cover. After the session, leave a star rating and a short review. It helps other students choose the right tutor.',
    draw: (t) => (
      <Frame active={t < 9 ? 'Messages' : 'Find tutors'}>
        {t < 9 ? <>
          <h3>Messages · Kwame</h3>
          <div className="vt-chat">
            {after(t, 0.5) && <p className="me" style={fade(t, 0.5)}>Hi! Can we cover recursion first?</p>}
            {after(t, 3) && <p style={fade(t, 3)}>Sure, bring the past question too.</p>}
            {after(t, 5.5) && <p className="me" style={fade(t, 5.5)}>Will do, see you Friday 🙌</p>}
          </div>
        </> : <>
          <h3>Kwame Asante · Reviews</h3>
          <div className="vt-card">
            <b>Write a review</b>
            <div className="vt-stars big">{'★★★★★'.split('').map((s, i) => <span key={i} className={t > 10.5 + i * 0.3 ? 'on' : ''}>{s}</span>)}</div>
            <span className="vt-input" style={{ minHeight: 44 }}>{typed(t, 12.5, 'Very patient and clear. Recommended!', 14)}</span>
            <Btn on={t > 16 && t < 16.4} style={{ marginTop: 8 }}>Post review</Btn>
          </div>
        </>}
      </Frame>
    ) },
  { title: 'Good to know', len: 16, caption: 'A few things to know. If you cancel within 24 hours of booking, your money comes back as credit. After that, there’s no refund, and you can cancel at most 3 times in 30 days. If anything goes wrong, use Complaints, and PTP will reply there.',
    draw: (t) => (
      <Frame active={t < 8 ? 'Bookings' : 'Complaints'}>
        {t < 8 ? <>
          <h3>Cancelling</h3>
          <div className="vt-card" style={fade(t, 0.3)}>
            <div className="vt-line"><span>Within 24 h of booking</span><b className="ok">Money back as credit</b></div>
            <div className="vt-line"><span>After 24 h</span><b className="bad">No refund</b></div>
            <div className="vt-line"><span>Tutor cancels</span><b className="ok">Always money back</b></div>
            <div className="vt-line"><span>Limit</span><b>3 cancels in 30 days</b></div>
          </div>
        </> : <>
          <h3>Complaints</h3>
          <div className="vt-card" style={fade(t, 8)}>
            <Field label="What is it about?" value="Session" />
            <Field label="Subject" value={typed(t, 9.5, 'Tutor arrived 20 minutes late', 16)} focus={t > 9 && t < 12} />
            <Btn on={t > 13 && t < 13.4}>Send to PTP</Btn>
          </div>
        </>}
      </Frame>
    ) },
  { title: 'You’re ready', len: 7, caption: 'That’s it! You’re ready to start learning. You can watch this again any time from Settings.',
    draw: (t) => (
      <div className="vt-center">
        <div className="vt-big-logo" style={fade(t, 0.2, 0.5)}>PTP<span>LEARN</span></div>
        <p style={fade(t, 1)}>Find a tutor, book, pay by MoMo, learn.</p>
      </div>
    ) },
];

// ---------- tutor scenes ----------
const T = [
  { title: 'Welcome', len: 4, caption: 'Welcome, tutor! Let’s show you around.',
    draw: L[0].draw },
  { title: 'Your profile', len: 22, caption: 'First, set up your tutor profile. Add the courses you got an A or a B plus in, choose your price and how long each session lasts, and tick whether you meet online, on campus, or both. Then upload your transcript. Only the PTP admin can see it.',
    draw: (t) => (
      <Frame role="tutor" active="Profile">
        <h3>Your tutor profile</h3>
        <div className="vt-two">
          <div>
            <Field label="Courses (A or B+)" value={typed(t, 1, 'DCIT 201 (A), DCIT 301 (B+)', 12)} focus={t > 0.8 && t < 4} />
            <div className="vt-two tight"><Field label="Price (GHS)" value={after(t, 6) ? '25' : ''} focus={t > 5 && t < 6.5} /><Field label="Minutes" value={after(t, 7.5) ? '60' : ''} focus={t > 7 && t < 8} /></div>
            <span className="vt-label">How you meet learners</span>
            <div className="vt-check on">✓ Online</div>
            <div className={`vt-check${after(t, 11) ? ' on' : ''}`}>{after(t, 11) ? '✓' : '○'} On campus</div>
            {after(t, 12) && <Field label="Where on campus?" value={typed(t, 12.5, 'Balme Library', 10)} style={fade(t, 12)} />}
          </div>
          <div className="vt-card">
            <b>Transcript</b><small>Only the PTP admin sees it.</small>
            <div className={`vt-upload${after(t, 18) ? ' done' : ''}`}>{after(t, 18) ? '✓ transcript.pdf' : 'Upload PDF'}</div>
            <Btn on={t > 20 && t < 20.4} style={{ marginTop: 10 }}>Save profile</Btn>
          </div>
        </div>
        <Cursor t={t} path={[[0, 560, 300], [0.8, 160, 94, true], [10.4, 120, 226, true], [16.5, 500, 150], [17.2, 500, 150, true], [19.4, 470, 200], [19.9, 470, 200, true]]} />
      </Frame>
    ) },
  { title: 'Approval', len: 10, caption: 'PTP checks your transcript to make sure your grades match. As soon as you’re approved, learners can find you and book sessions with you.',
    draw: (t) => (
      <Frame role="tutor" active="Home">
        <h3>Your status</h3>
        <div className="vt-card vt-center-card">
          {t < 5 ? <p className="vt-status" style={fade(t, 0.3)}><i className="dot chk" /> PTP is checking your transcript</p>
            : <p className="vt-status big" style={fade(t, 5)}><i className="dot ok" /> Approved! Learners can now book you.</p>}
        </div>
      </Frame>
    ) },
  { title: 'Your sessions', len: 14, caption: 'Every confirmed booking shows up under Sessions, with the learner’s name, the course, the time, and whether you’re meeting online or on campus. You can message the learner from there too.',
    draw: (t) => (
      <Frame role="tutor" active="Sessions">
        <h3>Sessions</h3>
        {[['9', 'JAN', 'Ama Owusu', 'DCIT 201', 'Fri 16:00 · On campus'], ['10', 'JAN', 'Kofi Annan', 'DCIT 301', 'Sat 10:00 · Online']].map(([d, m, n, c, w], k) => (
          <div key={n} className={`vt-row${after(t, 6) && k === 0 ? ' hover' : ''}`} style={fade(t, 0.5 + k * 0.5)}>
            <span className="vt-date"><b>{d}</b><small>{m}</small></span><span className="grow"><b>{n}</b> <span className="vt-tag">{c}</span><small>{w}</small></span><span className="vt-status"><i className="dot ok" /> Confirmed</span>
          </div>
        ))}
        {after(t, 8) && <div style={{ display: 'flex', gap: 8, marginTop: 6, ...fade(t, 8) }}><Btn>Session room</Btn><Btn line>Message</Btn></div>}
        <Cursor t={t} path={[[0, 470, 200], [5.5, 300, 112], [6.6, 300, 112, true], [10.5, 300, 212], [11.2, 300, 212, true]]} />
      </Frame>
    ) },
  { title: 'Teach', len: 16, caption: 'At session time, open the session room. The session starts and ends by itself at the booked time, so you can focus on teaching. Join the video call, or meet the learner at your campus spot. When the time is up, the session is marked complete.',
    draw: (t) => {
      const left = t < 4 ? null : Math.max(0, 3600 - Math.floor((t - 4) * 320));
      const mm = left == null ? '' : `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      return (
        <Frame role="tutor" active="Sessions">
          <h3>Session room · Ama · DCIT 201</h3>
          <div className="vt-card vt-room">
            <small>Meet in person</small><b>Balme Library, ground floor</b>
            <small style={{ marginTop: 10 }}>{t < 4 ? 'Starts in' : t < 13 ? 'In session · time left' : 'Session finished'}</small>
            <div className="vt-timer">{t < 4 ? '2 min' : t < 13 ? mm : '60:00'}</div>
            {t >= 4 && t < 13 && <div className="vt-progress"><span style={{ width: `${((t - 4) / 9) * 100}%` }} /></div>}
            {t >= 13 && <p className="vt-status" style={fade(t, 13)}><i className="dot ok" /> Completed by itself</p>}
          </div>
        </Frame>
      );
    } },
  { title: 'Get paid', len: 22, caption: 'Now the best part: getting paid. You earn 70 percent of every completed session. If your rating is 4.5 stars or higher, you get an extra 5 percent as a bonus. PTP sends your earnings to your MoMo number, and you’ll get a money alert when it arrives.',
    draw: (t) => (
      <Frame role="tutor" active="Earnings">
        <h3>Earnings</h3>
        <div className="vt-card">
          <div className="vt-line"><span>Session paid by learner</span><span>GHS 25.00</span></div>
          <div className="vt-line" style={fade(t, 2)}><span>Your share (70%)</span><span>GHS 17.50</span></div>
          <div className="vt-line" style={fade(t, 4)}><span>Rating bonus (4.8 ★, +5%)</span><span>GHS 1.25</span></div>
          <div className="vt-line total" style={fade(t, 6)}><span>You earn</span><b className="amber">GHS 18.75</b></div>
        </div>
        {after(t, 9) && t < 15.5 && (
          <div className="vt-coin-layer" style={fade(t, 9, 0.3)}>
            <Avatar text="PTP" c="#111" size={44} />
            <span className="vt-coin" style={{ left: `${ease((t - 9.8) / 1.8) * 100}%` }}>₵</span>
            <Avatar text="You" c="#2563EB" size={44} />
            <p>{t > 12 ? 'Paid to your MoMo ✓' : 'GHS 18.75'}</p>
          </div>
        )}
        {after(t, 15.5) && (
          <div className="vt-pop" style={fade(t, 15.5, 0.4)}>
            <span className="vt-coin static">₵</span><small>Money alert</small><b>You’ve been paid GHS 18.75</b><Btn>Nice!</Btn>
          </div>
        )}
      </Frame>
    ) },
  { title: 'Good to know', len: 16, caption: 'A few rules. If you cancel a session, the learner always gets a full refund, and you can cancel at most 3 times in 30 days. Learners review you after each session, so good teaching means more bookings. If you need help, use Complaints.',
    draw: (t) => (
      <Frame role="tutor" active="Complaints">
        <h3>Good to know</h3>
        <div className="vt-card" style={fade(t, 0.3)}>
          <div className="vt-line"><span>You cancel a session</span><b>Learner gets a full refund</b></div>
          <div className="vt-line" style={fade(t, 2)}><span>Cancel limit</span><b>3 in 30 days</b></div>
          <div className="vt-line" style={fade(t, 4)}><span>Reviews</span><b>Learners rate you after each session</b></div>
          <div className="vt-line" style={fade(t, 6)}><span>Need help?</span><b>Complaints, or message PTP</b></div>
        </div>
      </Frame>
    ) },
  { title: 'You’re ready', len: 7, caption: 'That’s it! You’re ready to start learning. You can watch this again any time from Settings.',
    draw: (t) => (
      <div className="vt-center">
        <div className="vt-big-logo" style={fade(t, 0.2, 0.5)}>PTP<span>LEARN</span></div>
        <p style={fade(t, 1)}>Set up your profile, teach, get paid.</p>
      </div>
    ) },
];

export const TOURS = { learner: L, tutor: T };

// Voice-over: the browser reads each caption aloud. It picks the most natural English voice
// on the device, and people can choose another one from the menu (remembered).
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const VOICE_KEY = 'ptp_tour_voice_name';
const englishVoices = () => (synth?.getVoices() || []).filter((v) => /^en/i.test(v.lang));
const score = (v) => (/natural|neural|online/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 25 : 0)
  + (/en-GB|en-GH|en-NG|en-ZA/i.test(v.lang) ? 10 : 0) + (/female|sonia|libby|jenny|aria|serena|kate|samantha|google uk english female/i.test(v.name) ? 8 : 0)
  + (/premium|enhanced|siri/i.test(v.name) ? 30 : 0) + (/samantha|daniel|karen|moira|serena|arthur|martha/i.test(v.name) ? 12 : 0)
  - (/espeak|compact|eloquence/i.test(v.name) ? 50 : 0)
  // iPhones and Macs also list joke voices; never pick those.
  - (/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|ralph|fred|junior|kathy|grandma|grandpa|rocko|shelley|eddy|flo|reed|sandy/i.test(v.name) ? 100 : 0);
function bestVoice(name) {
  const vs = englishVoices();
  return vs.find((v) => v.name === name) || [...vs].sort((a, b) => score(b) - score(a))[0] || null;
}
// talking.current is true while a line is being read, so the video waits for the voice to finish.
const talking = { current: false };
function say(text, name) {
  if (!synth) return;
  synth.cancel();
  const v = bestVoice(name);
  // Read it one sentence at a time: Chrome goes silent partway through long lines otherwise.
  const parts = text.match(/[^.!?;:]+[.!?;:]*/g)?.map((p) => p.trim()).filter(Boolean) || [text];
  const lines = parts.map((p) => {
    const u = new SpeechSynthesisUtterance(p);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 1; // normal speaking speed
    return u;
  });
  const last = lines[lines.length - 1];
  // Only this line's own end counts. (Stopping the previous line also fires an "end", which used to
  // make the video think the new line was finished, so it rushed ahead.)
  say.current = last;
  last.onend = last.onerror = () => { if (say.current === last) talking.current = false; };
  talking.current = true;
  // Safety: if a browser never says it finished, stop waiting after a sensible time.
  clearTimeout(say.timer);
  say.timer = setTimeout(() => { if (say.current === last) talking.current = false; }, (text.split(' ').length / 2 + 3) * 1000);
  lines.forEach((u) => synth.speak(u));
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function VideoTour({ role, name, onClose, onDone, firstTime = false }) {
  const scenes = TOURS[role] || L;
  const total = scenes.reduce((a, s) => a + s.len, 0);
  const starts = scenes.reduce((a, s, i) => [...a, i ? a[i - 1] + scenes[i - 1].len : 0], []);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(!reduce);
  const [scale, setScale] = useState(1);
  const [voiceName, setVoiceName] = useState(() => { try { return localStorage.getItem(VOICE_KEY) || ''; } catch { return ''; } }); // 'off' = muted
  const [voices, setVoices] = useState([]);
  const [watched, setWatched] = useState(0); // furthest point reached (first-timers can't jump past it)
  const box = useRef(null);
  const dialog = useRef(null);

  // Play: move the clock forward with the screen's refresh.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), raf;
    const tick = (now) => {
      setTime((s) => {
        let n = s + ((now - last) / 1000) * SPEED;
        // Don't move to the next chapter (or end) while the voice is still talking: hold the last frame.
        if (talking.current) {
          const next = starts.find((st) => st > s);
          const edge = next ?? total;
          if (n >= edge) n = edge - 0.001;
        }
        if (n >= total) { setPlaying(false); return total; }
        return n;
      });
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  // Fit the 640×360 screen to the box.
  useLayoutEffect(() => {
    const fit = () => box.current && setScale(Math.min(box.current.clientWidth / W, box.current.clientHeight / H));
    fit();
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { dialog.current?.focus(); }, []);

  const i = Math.max(0, starts.findLastIndex((s) => time >= s));
  const scene = scenes[i];
  const t = Math.min(time - starts[i], scene.len - 0.001);
  const ended = time >= total;
  const muted = voiceName === 'off';

  // Voices load late in some browsers.
  useEffect(() => {
    if (!synth) return;
    const load = () => setVoices([...englishVoices()].sort((a, b) => score(b) - score(a)));
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => { synth.removeEventListener?.('voiceschanged', load); synth.cancel(); };
  }, []);

  // Read the caption aloud when a chapter starts, or when play resumes.
  useEffect(() => {
    if (!synth) return;
    if (muted || !playing || ended) { synth.cancel(); talking.current = false; return; }
    say(scene.caption, voiceName);
  }, [i, playing, voiceName, ended]);

  const chooseVoice = (name) => {
    setVoiceName(name);
    try { localStorage.setItem(VOICE_KEY, name); } catch { /* ignore */ }
  };

  useEffect(() => { setWatched((w) => Math.max(w, time)); }, [time]);
  const limit = firstTime ? watched : total;
  const seek = (s) => { setTime(Math.max(0, Math.min(limit, s))); };

  const onKey = (e) => {
    if (e.key === 'Escape' && (!firstTime || ended)) onClose();
    else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); setPlaying((p) => !p); }
    else if (e.key === 'ArrowRight') seek(time + 5);
    else if (e.key === 'ArrowLeft') seek(time - 5);
  };

  return (
    <div className="tour-backdrop vt-backdrop">
      <div className="vt-player" role="dialog" aria-modal="true" aria-label="How PTP Learn works" tabIndex={-1} ref={dialog} onKeyDown={onKey}>
        <div className="vt-top">
          <span><b>How PTP Learn works</b>{name ? ` · for ${name}` : ''}</span>
          {(!firstTime || ended) && <button type="button" className="vt-close" onClick={ended ? onDone : onClose} aria-label="Close the tutorial">✕ Close</button>}
        </div>

        <div className="vt-stage" ref={box} onClick={() => (ended ? seek(0) : setPlaying(!playing))}>
          <div className="vt-screen" style={{ transform: `translate(-50%, -50%) scale(${scale})` }} aria-hidden="true">
            {scene.draw(t)}
          </div>
          {!playing && !ended && <span className="vt-big-play" aria-hidden="true">▶</span>}
        </div>

        <p className="vt-rotate">Turn your phone sideways for a bigger view</p>
        <p className="vt-caption" aria-live="polite">{scene.caption}</p>

        <div className="vt-bar" role="slider" tabIndex={0} aria-label="Video position" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(time)} aria-valuetext={`${clock(time / SPEED)} of ${clock(total / SPEED)}, ${scene.title}`}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * total); }}>
          {scenes.map((s, k) => (
            <span key={k} className="vt-chunk" style={{ flex: s.len }}>
              <i style={{ width: `${Math.min(100, Math.max(0, ((time - starts[k]) / s.len) * 100))}%` }} />
            </span>
          ))}
        </div>

        <div className="vt-controls">
          <button type="button" className="vt-play" onClick={() => (ended ? (seek(0), setPlaying(true)) : setPlaying(!playing))} aria-label={ended ? 'Replay' : playing ? 'Pause' : 'Play'}>
            {ended ? '↺' : playing ? '❚❚' : '▶'}
          </button>
          <span className="note">{clock(time / SPEED)} / {clock(total / SPEED)} · {scene.title}</span>
          {synth && voices.length > 0 && (
            <select className="vt-voice-pick" aria-label="Voice" value={muted ? 'off' : bestVoice(voiceName)?.name || ''} onChange={(e) => chooseVoice(e.target.value)}>
              <option value="off">🔇 Voice off</option>
              {voices.filter((v) => score(v) > -50).slice(0, 12).map((v) => <option key={v.name} value={v.name}>🔊 {v.name.replace(/^(Microsoft|Google|Apple)\s*/i, '').replace(/\s*Online \(Natural\)/i, ' (natural)').slice(0, 32)}</option>)}
            </select>
          )}
          <span style={{ flex: 1 }} />
          <select aria-label="Jump to chapter" value={i} onChange={(e) => { seek(starts[Number(e.target.value)]); }}>
            {scenes.map((s, k) => <option key={k} value={k} disabled={starts[k] > limit}>{k + 1}. {s.title}</option>)}
          </select>
          {ended && <button type="button" className="btn sm" onClick={onDone}>{role === 'tutor' ? 'Set up my profile' : 'Find a tutor'}</button>}
        </div>
      </div>
    </div>
  );
}
