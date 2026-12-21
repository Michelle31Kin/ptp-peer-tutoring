import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const stars = (n) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);

export default function FindTutors() {
  const [params, setParams] = useSearchParams();
  const course = params.get('course') || '';
  const [query, setQuery] = useState(course);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Ask the API for approved tutors, filtered by course if one is searched.
  useEffect(() => {
    setLoading(true);
    setError('');
    api('/tutors' + (course ? `?course=${encodeURIComponent(course)}` : ''))
      .then((d) => setTutors(Array.isArray(d) ? d : d.tutors ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [course]);

  function search(e) {
    e.preventDefault();
    const q = query.trim();
    setParams(q ? { course: q } : {});
  }

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Find tutors</h1>
          <p className="sub">
            {loading ? 'Loading…' : `${tutors.length} approved tutor${tutors.length === 1 ? '' : 's'}`}
            {course && !loading && <> for <b>{course.toUpperCase()}</b></>}
          </p>
        </div>
      </div>

      <form className="filters" onSubmit={search}>
        <div>
          <label htmlFor="q">Course code</label>
          <input id="q" placeholder="e.g. DCIT 201" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button className="btn">Search</button>
        {course && <button type="button" className="btn line" onClick={() => { setQuery(''); setParams({}); }}>Clear</button>}
      </form>

      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead>
            <tr><th>Tutor</th><th>Courses</th><th>Rating</th><th className="num">Price</th><th></th></tr>
          </thead>
          <tbody>
            {!loading && tutors.length === 0 && (
              <tr><td colSpan="5" className="empty">
                {course ? 'No approved tutors for that course yet.' : 'No approved tutors yet.'}
              </td></tr>
            )}
            {tutors.map((t) => {
              const name = t.user?.name || 'Tutor';
              return (
                <tr key={t._id}>
                  <td>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span className="av">{initials(name)}</span>
                      <div>
                        <Link to={`/tutors/${t._id}`} className="tname">{name}</Link>
                        {t.availability && <div className="note">{t.availability}</div>}
                      </div>
                    </div>
                  </td>
                  <td>{(t.courses || []).map((c) => <span key={c.code} className="tag">{c.code}</span>)}</td>
                  <td>
                    {t.ratingCount ? (
                      <><span className="stars">{stars(t.ratingAvg)}</span> <span className="note">{Number(t.ratingAvg).toFixed(1)} ({t.ratingCount})</span></>
                    ) : <span className="note">New</span>}
                  </td>
                  <td className="num">
                    <b>{ghs(t.sessionPrice)}</b>
                    <div className="note">per {t.sessionMinutes || 60}-min session</div>
                  </td>
                  <td className="num"><Link to={`/tutors/${t._id}`} className="btn sm line">View</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}