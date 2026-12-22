// Shows the user's photo if they have one, otherwise their initials.
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER = API.replace(/\/api\/?$/, '');

const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function Avatar({ user, size = 34 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  if (user?.photo) return <img className="av" style={style} src={SERVER + user.photo} alt="" />;
  return <span className="av" style={style}>{initials(user?.name)}</span>;
}
