import { useEffect, useState } from 'react';
import {
  checkHealth,
  getCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken
} from './api.js';
import SlotsTab from './components/SlotsTab.jsx';
import BookSlotTab from './components/BookSlotTab.jsx';
import BookingsTab from './components/BookingsTab.jsx';

const TABS = [
  {
    id: 'slots',
    label: 'Parking Slots',
    endpoints: '/api/slots'
  },
  {
    id: 'book',
    label: 'Book a Slot',
    endpoints: 'POST /api/bookings'
  },
  {
    id: 'bookings',
    label: 'Bookings',
    endpoints: '/api/bookings'
  }
];

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('slots');
  const [preselectedSlotId, setPreselectedSlotId] = useState('');
  const [health, setHealth] = useState({ status: 'checking', database: '', error: '' });

  async function fetchHealth() {
    try {
      const data = await checkHealth();
      setHealth({
        status: 'online',
        database: data.database || 'connected',
        error: ''
      });
    } catch (err) {
      setHealth({
        status: 'offline',
        database: 'disconnected',
        error: err.message
      });
    }
  }

  useEffect(() => {
    async function restoreSession() {
      if (!getStoredToken()) {
        setAuthLoading(false);
        return;
      }
      try {
        setUser(await getCurrentUser());
      } catch {
        setStoredToken(null);
      } finally {
        setAuthLoading(false);
      }
    }
    restoreSession();
    fetchHealth();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const result = authMode === 'register'
        ? await registerUser(authForm)
        : await loginUser({ email: authForm.email, password: authForm.password });
      setStoredToken(result.token);
      setUser(result.user);
      setAuthForm({ name: '', email: '', password: '' });
    } catch (err) {
      setAuthError(err.message);
    }
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
  }

  function handleSelectSlotToBook(slotId) {
    setPreselectedSlotId(slotId);
    setActiveTab('book');
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <form onSubmit={handleAuth} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Park</h1>
            <p className="text-sm text-slate-500">
              {authMode === 'login' ? 'Sign in to your account' : 'Create a normal user account'}
            </p>
          </div>
          {authMode === 'register' && (
            <input
              type="text"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              placeholder="Full name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          )}
          <input
            type="email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            placeholder="Email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
          <input
            type="password"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            placeholder="Password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {authError}
            </div>
          )}
          <button type="submit" className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            {authMode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login');
              setAuthError('');
            }}
            className="w-full text-sm font-medium text-blue-600"
          >
            {authMode === 'login' ? 'Create a normal user account' : 'Already have an account? Sign in'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-xs">
              P
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Park</h1>
              <p className="text-xs text-slate-500">Parking Management System</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              {user.name} · {user.role === 'admin' ? 'Admin' : 'User'}
            </span>
            <button
              type="button"
              onClick={fetchHealth}
              title={health.error || 'Click to re-check GET /api/health'}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                health.status === 'online'
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : health.status === 'checking'
                    ? 'border-slate-200 bg-slate-50 text-slate-600'
                    : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === 'online'
                    ? 'bg-blue-600'
                    : health.status === 'checking'
                      ? 'bg-slate-400'
                      : 'bg-red-600'
                }`}
              />
              <span>
                {health.status === 'online'
                  ? `API Online · DB ${health.database}`
                  : health.status === 'checking'
                    ? 'Checking API...'
                    : 'API Offline'}
              </span>
              <span className="font-mono text-[10px] opacity-75">GET /api/health</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive ? 'bg-blue-500 text-blue-50' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.endpoints}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {activeTab === 'slots' && (
          <SlotsTab
            onSelectSlotToBook={handleSelectSlotToBook}
            onMutationSuccess={fetchHealth}
            isAdmin={user.role === 'admin'}
          />
        )}
        {activeTab === 'book' && (
          <BookSlotTab
            preselectedSlotId={preselectedSlotId}
            onBookingCreated={fetchHealth}
          />
        )}
        {activeTab === 'bookings' && (
          <BookingsTab
            onMutationSuccess={fetchHealth}
            isAdmin={user.role === 'admin'}
          />
        )}
      </main>
    </div>
  );
}
