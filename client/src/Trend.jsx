import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import Chart from './Chart.jsx';
import { SLOTS, formatDate, today } from './format.js';

const DAYS = 14;
const ACCENT = '#0f6b66';
const RANGE = 'rgba(15, 107, 102, 0.18)';
const GRID = '#e3e5e9';

const mean = (values) => Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
const shortDate = (date) => formatDate(date).slice(0, -5);

function lastDays() {
  const end = new Date(`${today()}T00:00:00Z`);
  return Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(end);
    day.setUTCDate(end.getUTCDate() - (DAYS - 1 - i));
    return day.toISOString().slice(0, 10);
  });
}

function analyse(readings) {
  const dates = lastDays();
  const recent = readings.filter((r) => dates.includes(r.date));
  if (!recent.length) return null;

  const days = dates.map((date) => {
    const values = recent.filter((r) => r.date === date).map((r) => r.value);
    return values.length
      ? { date, average: mean(values), range: [Math.min(...values), Math.max(...values)] }
      : { date, average: null, range: null };
  });
  const slots = Object.entries(SLOTS)
    .map(([key, label]) => {
      const values = recent.filter((r) => r.slot === key).map((r) => r.value);
      return values.length ? { label, average: mean(values) } : null;
    })
    .filter(Boolean);
  const ranked = [...slots].sort((a, b) => b.average - a.average);
  const values = recent.map((r) => r.value);

  let streak = 0;
  for (let i = days.length - 1; i >= 0 && days[i].average !== null; i--) streak++;

  return {
    streak,
    days,
    slots,
    top: ranked[0],
    bottom: ranked[ranked.length - 1],
    average: mean(values),
    high: Math.max(...values),
    low: Math.min(...values),
    count: values.length,
  };
}

const trendOptions = {
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { align: 'start', labels: { usePointStyle: true, boxHeight: 8 } },
    tooltip: {
      callbacks: {
        label: ({ dataset, raw }) =>
          Array.isArray(raw) ? `${dataset.label}: ${raw[0]} to ${raw[1]} mg/dl` : `${dataset.label}: ${raw} mg/dl`,
      },
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
    y: { beginAtZero: false, grace: '10%', grid: { color: GRID }, border: { display: false } },
  },
};

const slotOptions = {
  indexAxis: 'y',
  plugins: { legend: { display: false }, tooltip: { callbacks: { label: ({ raw }) => `${raw} mg/dl on average` } } },
  scales: {
    x: { beginAtZero: true, grid: { color: GRID }, border: { display: false } },
    y: { grid: { display: false } },
  },
};

export default function Trend({ version }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let outdated = false;
    api('GET', `/readings?limit=${DAYS * 4}`)
      .then(({ readings }) => !outdated && setStats(analyse(readings)))
      .catch(() => !outdated && setStats(null));
    return () => {
      outdated = true;
    };
  }, [version]);

  const trend = useMemo(
    () =>
      stats && {
        labels: stats.days.map((day) => shortDate(day.date)),
        datasets: [
          {
            type: 'line',
            label: 'Daily average',
            data: stats.days.map((day) => day.average),
            borderColor: ACCENT,
            backgroundColor: ACCENT,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.3,
            spanGaps: true,
          },
          {
            label: 'Lowest to highest',
            data: stats.days.map((day) => day.range),
            backgroundColor: RANGE,
            borderRadius: 4,
            borderSkipped: false,
            maxBarThickness: 12,
          },
        ],
      },
    [stats],
  );

  const bySlot = useMemo(
    () =>
      stats && {
        labels: stats.slots.map((slot) => slot.label),
        datasets: [{ data: stats.slots.map((slot) => slot.average), backgroundColor: ACCENT, borderRadius: 4, maxBarThickness: 16 }],
      },
    [stats],
  );

  if (!stats) return null;

  return (
    <section className="card trend" aria-labelledby="trend-title">
      <h2 id="trend-title">Your last 14 days</h2>
      <dl className="kpis">
        <div><dt>Average</dt><dd>{stats.average}</dd></div>
        <div><dt>Highest</dt><dd>{stats.high}</dd></div>
        <div><dt>Lowest</dt><dd>{stats.low}</dd></div>
        <div><dt>Logged</dt><dd>{stats.count}/{DAYS * 4}</dd></div>
      </dl>
      {stats.streak > 1 && (
        <p className="streak">
          {stats.streak === DAYS ? `You logged every one of the last ${DAYS} days.` : `You have logged ${stats.streak} days in a row.`}
        </p>
      )}
      <h3>Daily average and range (mg/dl)</h3>
      <div className="plot">
        <Chart type="bar" data={trend} options={trendOptions} label="Daily average glucose with lowest and highest reading" />
      </div>
      <h3>Average by time of day (mg/dl)</h3>
      <div className="plot short">
        <Chart
          type="bar"
          data={bySlot}
          options={slotOptions}
          label={stats.slots.map((slot) => `${slot.label} ${slot.average}`).join(', ')}
        />
      </div>
      {stats.slots.length > 1 && (
        <p className="insight">
          {stats.top.label} averages highest at {stats.top.average} mg/dl, and {stats.bottom.label.toLowerCase()} lowest
          at {stats.bottom.average} mg/dl.
        </p>
      )}
    </section>
  );
}
