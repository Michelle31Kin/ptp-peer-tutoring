import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

const time = (d) => {
  const t = new Date(d);
  const today = new Date().toDateString() === t.toDateString();
  return today ? t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
const POLL_MS = 8000;
const visible = () => !document.hidden; // don't poll when the tab is in the background

export default function Messages() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const withId = params.get('with');
  const [convos, setConvos] = useState(null);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);

  const loadConvos = () => api('/messages').then((d) => setConvos(d.conversations ?? [])).catch((err) => setError(err.message));
  const loadThread = () => withId && api(`/messages/${withId}`).then(setThread).catch((err) => setError(err.message));

  useEffect(() => {
    loadConvos();
    const t = setInterval(() => visible() && loadConvos(), POLL_MS * 2);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setThread(null);
    setError('');
    if (!withId) return;
    loadThread();
    const t = setInterval(() => visible() && loadThread(), POLL_MS);
    return () => clearInterval(t);
  }, [withId]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [thread?.messages?.length]);

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    setError('');
    try {
      await api(`/messages/${withId}`, { method: 'POST', body: { text: t } });
      setText('');
      await Promise.all([loadThread(), loadConvos()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const me = String(user?.id || user?._id);
  return (
    <main><div className="wrap">
      <div className="head"><div><h1>Messages</h1><p className="sub">Chat with your tutors, learners and PTP.</p></div></div>
      <div className={`chat ${withId ? 'has-thread' : ''}`}>
        <aside className="panel chat-list">
          {convos === null && <p className="empty">Loading…</p>}
          {convos && convos.length === 0 && <p className="empty">No messages yet. Open a tutor's profile and press “Message”.</p>}
          {(convos || []).map((c) => (
            <button key={c.user._id} className={`chat-item ${withId === c.user._id ? 'on' : ''}`} onClick={() => setParams({ with: c.user._id })}>
              <Avatar user={c.user} size={36} />
              <span className="chat-item-text">
                <b>{c.user.name}</b>
                <span className="note">{String(c.last.from) === me ? 'You: ' : ''}{c.last.text}</span>
              </span>
              <span className="chat-item-meta">
                <span className="note">{time(c.last.createdAt)}</span>
                {c.unread > 0 && <span className="dot">{c.unread}</span>}
              </span>
            </button>
          ))}
        </aside>

        <section className="panel chat-thread">
          {!withId && <p className="empty">Choose a conversation.</p>}
          {withId && !thread && !error && <p className="empty">Loading…</p>}
          {thread && (
            <>
              <div className="chat-head">
                <button className="btn line sm back" onClick={() => setParams({})}>←</button>
                <Avatar user={thread.with} size={32} />
                <div><b>{thread.with.name}</b><div className="note">{thread.with.role === 'admin' ? 'PTP admin' : thread.with.role}</div></div>
              </div>
              <div className="chat-body">
                {thread.messages.length === 0 && <p className="empty">Say hello to {thread.with.name.split(' ')[0]}.</p>}
                {thread.messages.map((m) => (
                  <div key={m._id} className={`bubble ${String(m.from) === me ? 'mine' : ''}`}>
                    <p>{m.text}</p>
                    <span>{time(m.createdAt)}</span>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              {thread.canSend ? (
                <form className="chat-send" onSubmit={send}>
                  <input aria-label="Message" placeholder="Type a message" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
                  <button className="btn" disabled={busy || !text.trim()}>Send</button>
                </form>
              ) : thread.with?.role === 'admin' && user?.role === 'learner'
                ? <p className="note pad">To reach PTP, <Link to="/complaints">file a complaint</Link>. PTP will reply there.</p>
                : <p className="note pad">You can't message this person.</p>}
            </>
          )}
          {error && <p className="err pad" role="alert">{error}</p>}
        </section>
      </div>
    </div></main>
  );
}
