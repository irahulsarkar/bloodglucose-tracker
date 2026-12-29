const PATHS = {
  add: 'M12 5v14M5 12h14',
  today: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  reports: 'M5 20V11M12 20V4M19 20v-6',
  history: 'M4 6h16M4 12h16M4 18h10',
  logout: 'M9 4H5v16h4M15 8l4 4-4 4M19 12H9',
};

export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
