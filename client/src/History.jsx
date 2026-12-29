import { useEffect, useState } from 'react';
import { api } from './api.js';
import { SLOTS, formatDate } from './format.js';

const PAGE_SIZE = 20;

async function downloadCsv() {
  const rows = [];
  let total = 1;
  for (let page = 1; rows.length < total; page++) {
    const result = await api('GET', `/readings?page=${page}&limit=100`);
    if (!result.readings.length) break;
    total = result.total;
    rows.push(...result.readings);
  }
  const lines = rows.map((r) => `${r.date},${SLOTS[r.slot]},${r.value}`);
  const file = new Blob([['Date,Time slot,mg/dl', ...lines].join('\r\n')], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'glucose-readings.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function History({ version, onEdit, onDeleted }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let outdated = false;
    api('GET', `/readings?page=${page}&limit=${PAGE_SIZE}`)
      .then((result) => {
        if (outdated) return;
        if (result.readings.length === 0 && page > 1) setPage(page - 1);
        else setData(result);
        setError('');
      })
      .catch((err) => !outdated && setError(err.message));
    return () => {
      outdated = true;
    };
  }, [page, version]);

  async function handleDelete(reading) {
    const name = `${SLOTS[reading.slot]}, ${formatDate(reading.date)}`;
    if (!window.confirm(`Delete this reading?\n${name}: ${reading.value} mg/dl`)) return;
    try {
      await api('DELETE', `/readings/${reading.id}`);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  }

  const pageCount = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  return (
    <section className="card history" aria-labelledby="history-title">
      <div className="card-head">
        <h2 id="history-title">All readings</h2>
        {data?.total > 0 && (
          <button type="button" className="quiet" onClick={() => downloadCsv().catch((err) => setError(err.message))}>
            Download CSV
          </button>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {data?.total === 0 && (
        <p className="empty">
          <img src="/assets/empty-history.png" alt="" />
          <strong>You have no readings yet.</strong>
          Use the form to add your first one.
        </p>
      )}
      {data?.total > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time slot</th>
              <th className="number">mg/dl</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {data.readings.map((reading) => {
              const name = `${SLOTS[reading.slot]} reading, ${formatDate(reading.date)}`;
              return (
                <tr key={reading.id}>
                  <td>{formatDate(reading.date)}</td>
                  <td>{SLOTS[reading.slot]}</td>
                  <td className="number">{reading.value}</td>
                  <td className="actions">
                    <button type="button" className="quiet" aria-label={`Edit ${name}`} onClick={() => onEdit(reading)}>
                      Edit
                    </button>
                    <button type="button" className="quiet danger" aria-label={`Delete ${name}`} onClick={() => handleDelete(reading)}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {pageCount > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="quiet" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Newer
          </button>
          <span>Page {page} of {pageCount}</span>
          <button type="button" className="quiet" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
            Older
          </button>
        </nav>
      )}
    </section>
  );
}
