export const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
export const when = (d) =>
  new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const day = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// How a tutor meets learners. Old profiles without a choice are online only.
export const modesOf = (t) => (t?.meetModes?.length ? t.meetModes : ['online']);
export const MODE_LABEL = { online: 'Online', campus: 'On campus' };
