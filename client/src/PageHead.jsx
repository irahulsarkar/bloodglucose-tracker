import { formatDate, today } from './format.js';

const ART = { today: 'login-art', reports: 'empty-report', history: 'empty-history' };

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function PageHead({ page, title, name }) {
  return (
    <header className="hero">
      <div>
        <h1>{page === 'today' ? `${greeting()}, ${name.split(' ')[0]}` : title}</h1>
        <p>{formatDate(today())}</p>
      </div>
      <img src={`/assets/${ART[page]}.png`} alt="" />
    </header>
  );
}
