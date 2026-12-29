import { useEffect, useState } from 'react';
import { api } from './api.js';
import { SLOTS, formatRange, today } from './format.js';

const TYPES = { daily: 'Daily', 'month-to-date': 'Month to date', monthly: 'Previous month' };

export default function Report({ version, todayOnly = false, onPick, onEdit }) {
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(today);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return;
    let outdated = false;
    api('GET', `/reports/${type}?date=${date}`)
      .then((data) => {
        if (outdated) return;
        setReport(data);
        setError('');
      })
      .catch((err) => !outdated && setError(err.message));
    return () => {
      outdated = true;
    };
  }, [type, date, version]);

  return (
    <section className="card" aria-labelledby="report-title">
      <div className="card-head">
        <h2 id="report-title">{todayOnly ? "Your four readings" : "Summary"}</h2>
        {!todayOnly && (
          <button type="button" className="quiet" onClick={() => window.print()}>
            Print
          </button>
        )}
      </div>
      {!todayOnly && (
        <div className="report-controls">
          <div className="tabs" role="group" aria-label="Report type">
            {Object.entries(TYPES).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={key === type} onClick={() => setType(key)}>
                {label}
              </button>
            ))}
          </div>
          <label>
            Selected date
            <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {!error && report && todayOnly && report.readings && <DaySlots readings={report.readings} onPick={onPick} onEdit={onEdit} />}
      {!error && report && !todayOnly && <ReportBody report={report} />}
    </section>
  );
}

function DaySlots({ readings, onPick, onEdit }) {
  return (
    <ul className="day">
      {Object.entries(SLOTS).map(([slot, label]) => {
        const reading = readings.find((item) => item.slot === slot);
        return (
          <li key={slot}>
            <button
              type="button"
              className={reading ? 'slot' : 'slot empty-slot'}
              onClick={() => (reading ? onEdit(reading) : onPick(slot))}
            >
              <span>{label}</span>
              <strong>{reading ? reading.value : '+'}</strong>
              <small>{reading ? 'mg/dl' : 'Add'}</small>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ReportBody({ report }) {
  const range = formatRange(report.from, report.to);

  if (report.count === 0) {
    return (
      <p className="empty">
        <img src="/assets/empty-report.png" alt="" />
        <strong>No readings for {range}.</strong>
        Add one and it will show up here.
      </p>
    );
  }

  return (
    <>
      <h3>{range}</h3>
      <dl className="stats">
        <Stat label="Average" value={report.average.toFixed(1)} unit="mg/dl" />
        <Stat label="Highest" value={report.highest} unit="mg/dl" />
        <Stat label="Lowest" value={report.lowest} unit="mg/dl" />
        <Stat label="Readings" value={report.count} />
      </dl>
      {report.readings && (
        <ul className="slots">
          {Object.entries(SLOTS).map(([slot, label]) => {
            const reading = report.readings.find((item) => item.slot === slot);
            return (
              <li key={slot}>
                <span>{label}</span>
                {reading ? <strong>{reading.value} mg/dl</strong> : <span className="muted">Not recorded</span>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Stat({ label, value, unit }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} {unit && <small>{unit}</small>}
      </dd>
    </div>
  );
}
