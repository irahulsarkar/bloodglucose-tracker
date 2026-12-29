import { useState } from 'react';
import { api } from './api.js';
import './auth.css';

function Field({ label, ...input }) {
  return (
    <label className="field">
      <input {...input} placeholder=" " />
      <span>{label}</span>
    </label>
  );
}

export default function AuthForm({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      onLogin(await api('POST', isNew ? '/auth/register' : '/auth/login', fields));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="signin">
      <section className="about">
        <p className="wordmark">Sweety</p>
        <h1>Keep track of your blood glucose.</h1>
        <p className="lead">A simple logbook for people living with diabetes.</p>
        <dl>
          <div>
            <dt>Log your day</dt>
            <dd>Up to four readings: fasting, after breakfast, after lunch and after dinner.</dd>
          </div>
          <div>
            <dt>See your reports</dt>
            <dd>Highest, lowest and average for a day, the month so far or the previous month.</dd>
          </div>
          <div>
            <dt>Spot patterns</dt>
            <dd>A 14-day chart and your averages by time of day, ready to show your doctor.</dd>
          </div>
        </dl>
      </section>

      <form className="signin-card" onSubmit={handleSubmit} noValidate>
        <div className="signin-intro">
          <h2>{isNew ? 'Create your account' : 'Sign in'}</h2>
          <p>{isNew ? 'It takes a name, an email and a password.' : 'Use your Sweety account.'}</p>
        </div>

        <div className="signin-fields">
          {isNew && <Field label="Name" name="name" autoComplete="name" />}
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isNew ? 'new-password' : 'current-password'}
          />
          {isNew && <p className="hint">Use at least 8 characters.</p>}
          <label className="show-password">
            <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
            Show password
          </label>
          {error && <p className="error" role="alert">{error}</p>}

          <div className="signin-actions">
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setIsNew(!isNew);
                setError('');
              }}
            >
              {isNew ? 'Sign in instead' : 'Create account'}
            </button>
            <button disabled={busy}>{isNew ? 'Create' : 'Sign in'}</button>
          </div>
        </div>
      </form>
    </main>
  );
}
