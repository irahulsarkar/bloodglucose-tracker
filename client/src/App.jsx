import { useEffect, useRef, useState } from 'react';
import { clearSession, loadSession, saveSession } from './api.js';
import AuthForm from './AuthForm.jsx';
import History from './History.jsx';
import Icon from './Icon.jsx';
import PageHead from './PageHead.jsx';
import ReadingForm from './ReadingForm.jsx';
import Report from './Report.jsx';
import Trend from './Trend.jsx';
import './shell.css';

const PAGES = { today: 'Today', reports: 'Reports', history: 'History' };

function currentSlot() {
  const hour = new Date().getHours();
  if (hour < 10) return 'morning';
  if (hour < 13) return 'after_breakfast';
  return hour < 19 ? 'after_lunch' : 'after_dinner';
}

function Modal({ onClose, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    node.querySelector('.value-input').focus();
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-label="Glucose reading"
      onCancel={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      {children}
    </dialog>
  );
}

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [page, setPage] = useState('today');
  const [editing, setEditing] = useState(null);
  const [slot, setSlot] = useState(null);
  const [notice, setNotice] = useState('');
  // bumped after every change so the report and history reload
  const [version, setVersion] = useState(0);

  function handleLogin(newSession) {
    saveSession(newSession);
    setSession(newSession);
    setPage('today');
  }

  function handleLogout() {
    if (!window.confirm('Log out of Sweety?')) return;
    setNotice('');
    clearSession();
    setEditing(null);
    setSession(null);
  }

  function handleChanged(message) {
    setNotice(typeof message === 'string' ? message : '');
    setEditing(null);
    setSlot(null);
    setVersion((current) => current + 1);
  }

  function openPage(next) {
    setNotice('');
    setEditing(null);
    setSlot(null);
    setPage(next);
  }

  function handleEdit(reading) {
    setEditing(reading);
    setPage('today');
  }

  function closeForm() {
    setEditing(null);
    setSlot(null);
  }

  if (!session) return <AuthForm onLogin={handleLogin} />;

  const initial = session.user.name.charAt(0).toUpperCase();

  return (
    <div className="app">
      <header className="topbar">
        <img src="/assets/app-icon.png" alt="" width="22" height="22" />
        <span>Sweety</span>
        <button type="button" className="profile-button" popoverTarget="profile" aria-label="Your profile">
          {initial}
        </button>
        <div id="profile" className="profile-menu" popover="auto">
          <span className="avatar" aria-hidden="true">{initial}</span>
          <strong>{session.user.name}</strong>
          <span>{session.user.email}</span>
          <button type="button" className="quiet" onClick={handleLogout}>
            <Icon name="logout" />
            Log out
          </button>
        </div>
      </header>

      <nav className="nav" aria-label="Main">
        {Object.entries(PAGES).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="nav-item"
            aria-current={key === page ? 'page' : undefined}
            onClick={() => openPage(key)}
          >
            <Icon name={key} />
            {label}
          </button>
        ))}
      </nav>

      <main className="content">
        <PageHead page={page} title={PAGES[page]} name={session.user.name} />
        {page === 'today' && (
          <div className="today">
            <Report
              version={version}
              todayOnly
              onEdit={setEditing}
              onPick={(next) => {
                setEditing(null);
                setSlot(next);
              }}
            />
            <div className="add-row">
              <button
                type="button"
                onClick={() => {
                  setNotice('');
                  setSlot(currentSlot());
                }}
              >
                <Icon name="add" />
                Add reading
              </button>
              <p className="saved" role="status">{notice}</p>
            </div>
            {(editing || slot) && (
              <Modal key={editing?.id ?? slot} onClose={closeForm}>
                <ReadingForm reading={editing} initialSlot={slot} onSaved={handleChanged} onCancel={closeForm} />
              </Modal>
            )}
            <Trend version={version} />
          </div>
        )}
        {page === 'reports' && (
          <>
            <Report version={version} />
            <Trend version={version} />
          </>
        )}
        {page === 'history' && <History version={version} onEdit={handleEdit} onDeleted={handleChanged} />}
      </main>
    </div>
  );
}
