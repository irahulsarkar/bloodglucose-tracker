import { useState } from 'react';
import { api } from './api.js';
import { SLOTS, formatDate, today } from './format.js';

export default function ReadingForm({ reading, initialSlot, onSaved, onCancel }) {
  const [date, setDate] = useState(reading?.date ?? today());
  const [slot, setSlot] = useState(reading?.slot ?? initialSlot ?? 'morning');
  const [value, setValue] = useState(reading?.value ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const method = reading ? 'PUT' : 'POST';
      const path = reading ? `/readings/${reading.id}` : '/readings';
      const result = await api(method, path, { date, slot, value });
      setValue('');
      onSaved(`Saved ${result.value} mg/dl for ${formatDate(result.date)}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>{reading ? 'Edit reading' : 'Add a reading'}</h2>
      <label>
        Date
        <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        Time slot
        <select value={slot} onChange={(e) => setSlot(e.target.value)}>
          {Object.entries(SLOTS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </label>
      <label>
        Glucose (mg/dl)
        <input
          className="value-input"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'reading-error' : undefined}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      {error && <p id="reading-error" className="error" role="alert">{error}</p>}
      <button disabled={busy}>{reading ? 'Save changes' : 'Add reading'}</button>
      <button type="button" className="quiet" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}
