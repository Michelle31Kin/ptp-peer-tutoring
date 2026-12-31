// Seasonal looks. To add one, add an entry to SEASONS: when it runs, its colours, an emblem and a greeting.
// It switches on by itself on those dates. People can turn seasonal looks off in Settings.
// To preview one any day, open the site with ?season=christmas (or newyear, independence, ...). ?season=off clears it.

const KEY = 'ptp_seasons'; // 'off' = the person turned seasonal looks off
const PREVIEW = 'ptp_season_preview';

// Easter Sunday (Gregorian), for Good Friday to Easter Monday.
function easter(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
const md = (d) => (d.getMonth() + 1) * 100 + d.getDate(); // 25 Dec -> 1225
const between = (d, from, to) => (from <= to ? md(d) >= from && md(d) <= to : md(d) >= from || md(d) <= to);

export const SEASONS = {
  newyear: {
    when: (d) => between(d, 1231, 103),
    colors: ['#FBBF24', '#60A5FA', '#FFFFFF'],
    emblem: 'spark',
    effect: 'fireworks',
    title: (d) => String(d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear()),
    greeting: () => 'Happy New Year from PTP Learn!',
  },
  christmas: {
    when: (d) => between(d, 1201, 1226),
    colors: ['#FBBF24', '#15803D', '#B91C1C'],
    emblem: ['tree', 'cross'],
    effect: 'snow',
    title: () => 'Merry Christmas',
    greeting: () => 'Celebrating the birth of Jesus Christ.',
  },
  independence: {
    when: (d) => between(d, 304, 307),
    colors: ['#CE1126', '#FCD116', '#006B3F'],
    emblem: 'star',
    effect: 'fireworks',
    title: () => 'Happy Independence Day',
    greeting: (d) => `${d.getFullYear() - 1957} years of freedom and justice, Ghana!`,
  },
  republic: {
    when: (d) => md(d) === 701,
    colors: ['#CE1126', '#FCD116', '#006B3F'],
    emblem: 'star',
    effect: 'fireworks',
    title: () => 'Happy Republic Day',
    greeting: () => 'Celebrating Ghana today.',
  },
  founders: {
    when: (d) => md(d) === 804 || md(d) === 921,
    colors: ['#CE1126', '#FCD116', '#006B3F'],
    emblem: 'star',
    title: (d) => (md(d) === 804 ? "Founders' Day" : 'Kwame Nkrumah Memorial Day'),
    greeting: (d) => (md(d) === 804 ? 'Honouring the founders of Ghana.' : 'Remembering Osagyefo Dr Kwame Nkrumah.'),
  },
  valentine: {
    when: (d) => between(d, 213, 214),
    colors: ['#E11D48', '#FB7185', '#FFFFFF'],
    emblem: 'heart',
    effect: 'hearts',
    title: () => 'Happy Valentine’s Day',
    greeting: () => 'Share PTP with a study buddy.',
  },
  easter: {
    when: (d) => {
      const e = easter(d.getFullYear());
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return t >= new Date(e.getTime() - 2 * 864e5) && t <= new Date(e.getTime() + 864e5);
    },
    colors: ['#FBBF24', '#B91C1C', '#FFFFFF'],
    emblem: 'cross',
    title: (d) => {
      const e = easter(d.getFullYear());
      return d.getMonth() === e.getMonth() && d.getDate() === e.getDate() - 2 ? 'Good Friday' : 'He is risen';
    },
    greeting: (d) => {
      const e = easter(d.getFullYear());
      return d.getMonth() === e.getMonth() && d.getDate() === e.getDate() - 2
        ? 'Remembering the cross of Jesus Christ.'
        : 'Happy Easter from PTP Learn.';
    },
  },
};

export function seasonsOn() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setSeasonsOn(on) {
  try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, 'off'); } catch { /* ignore */ }
  applySeason();
}

// Which season (if any) is showing right now.
export function currentSeason(date = new Date()) {
  try {
    const q = new URLSearchParams(window.location.search).get('season');
    if (q === 'off') sessionStorage.removeItem(PREVIEW);
    else if (q && SEASONS[q]) sessionStorage.setItem(PREVIEW, q);
    const preview = sessionStorage.getItem(PREVIEW);
    if (preview && SEASONS[preview]) return preview;
  } catch { /* ignore */ }
  if (!seasonsOn()) return null;
  return Object.keys(SEASONS).find((k) => SEASONS[k].when(date)) || null;
}

// Puts the season's colours on the page (used by CSS as --season-1/2/3).
export function applySeason() {
  const key = currentSeason();
  const root = document.documentElement;
  if (!key) {
    delete root.dataset.season;
    ['--season-1', '--season-2', '--season-3'].forEach((v) => root.style.removeProperty(v));
  } else {
    root.dataset.season = key;
    SEASONS[key].colors.forEach((c, i) => root.style.setProperty(`--season-${i + 1}`, c));
  }
  window.dispatchEvent(new Event('ptp:season'));
  return key;
}
