import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api/gifts';

const OCCASION_CHIPS = ['Birthday', 'Anniversary', 'Graduation', 'Thank You', 'Just Because'];
const VIBE_CHIPS = ['Cozy & Aesthetic', 'Art & Stationery', 'Tech & Desk', 'Foodie Treats', 'Sentimental'];

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [recipient, setRecipient] = useState('');
  const [occasion, setOccasion] = useState('');
  const [interests, setInterests] = useState('');
  const [budget, setBudget] = useState('');

  const [gifts, setGifts] = useState([]);
  const [savedGifts, setSavedGifts] = useState([]);
  const [loadingGenerate, setLoadingGenerate] = useState(false);
  const [savingIndex, setSavingIndex] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  const toArray = (value) => {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.gifts)) return value.gifts;
    if (Array.isArray(value?.savedGifts)) return value.savedGifts;
    if (Array.isArray(value?.data)) return value.data;
    return [];
  };

  const loadSavedGifts = async (userId) => {
    if (!userId) return;
    try {
      const res = await axios.get(`${API_BASE}/saved/${userId}`);
      setSavedGifts(toArray(res?.data));
    } catch (err) {
      console.error('Failed to load saved gifts:', err?.response?.data || err.message);
      setSavedGifts([]);
    }
  };

  useEffect(() => {
    let active = true;
    try {
      const rawUser = localStorage.getItem('user');
      if (!rawUser) {
        navigate('/login', { replace: true });
        return;
      }
      const parsed = JSON.parse(rawUser);
      const userId = parsed?._id || parsed?.id || parsed?.userId;
      if (!parsed || !userId) {
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
        return;
      }

      const normalizedUser = { ...parsed, _id: userId };
      if (active) {
        setUser(normalizedUser);
      }
      loadSavedGifts(userId);
    } catch {
      localStorage.removeItem('user');
      navigate('/login', { replace: true });
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addInterestChip = (vibe) => {
    setInterests((prev) => {
      const parts = prev
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.some((p) => p.toLowerCase() === vibe.toLowerCase())) return prev;
      return parts.length ? `${parts.join(', ')}, ${vibe}` : vibe;
    });
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setErrorBanner('');

    if (!recipient.trim() || !occasion.trim() || !interests.trim() || !budget.trim()) {
      setErrorBanner('Please fill in recipient, occasion, interests, and budget.');
      return;
    }

    setLoadingGenerate(true);
    try {
      const res = await axios.post(`${API_BASE}/generate`, {
        recipient: recipient.trim(),
        occasion: occasion.trim(),
        interests: interests.trim(),
        budget: budget.trim(),
      });
      setGifts(toArray(res?.data));
    } catch (err) {
      setErrorBanner(
        err?.response?.data?.message ||
          'Could not generate gifts right now—check backend / Gemini API.'
      );
    } finally {
      setLoadingGenerate(false);
    }
  };

  const handleSaveGift = async (gift, idx) => {
    setStatusMessage('');
    setErrorBanner('');

    const userId = user?._id || user?.id;
    if (!userId) {
      setErrorBanner('Your session is missing a user ID. Please log in again.');
      navigate('/login', { replace: true });
      return;
    }

    setSavingIndex(idx);
    try {
      const payload = {
        userId,
        recipient: recipient.trim(),
        occasion: occasion.trim(),
        interests: interests.trim(),
        budget: budget.trim(),
        title: gift?.title || 'Gift Idea',
        category: gift?.category || 'General',
        price: gift?.price || budget.trim() || '',
        description: gift?.description || '',
      };

      const res = await axios.post(`${API_BASE}/save`, payload);
      const created =
        res?.data?.gift || res?.data?.savedGift || res?.data?.data || res?.data;

      if (created && typeof created === 'object' && (created.title || created._id)) {
        setSavedGifts((prev) => [created, ...toArray(prev)]);
      } else {
        await loadSavedGifts(userId);
      }
      setStatusMessage('Gift saved to your vault!');
    } catch (err) {
      console.error('Save gift error:', err?.response?.data || err.message);
      setErrorBanner(
        err?.response?.data?.message ||
          `Save failed (${err?.response?.status || 'network error'}). Check backend terminal.`
      );
    } finally {
      setSavingIndex(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  const safeGifts = toArray(gifts);
  const safeSavedGifts = toArray(savedGifts);

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-100 via-purple-100 to-sky-100 text-slate-800">
      <header className="border-b border-white/70 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-extrabold tracking-tight text-purple-950">
              GiftBuddy AI Studio
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-purple-50 border border-purple-100 px-3.5 py-1.5 text-xs font-semibold text-purple-900">
              Vault: {safeSavedGifts.length} saved
            </span>
            {user?.name && (
              <span className="text-sm font-semibold text-slate-700">
                Hi, <span className="text-purple-800">{user.name}</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-white border border-purple-200 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-purple-900 hover:bg-purple-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-12">
        <section className="rounded-[2rem] bg-white/85 backdrop-blur-xl p-6 sm:p-9 shadow-xl border border-white">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mb-1">
            Find Thoughtful Gifts That Feel Effortless
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Enter recipient details or pick quick vibes, generate ideas, and save favorites to MongoDB.
          </p>

          {errorBanner && (
            <div className="mb-4 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">
              {errorBanner}
            </div>
          )}

          {statusMessage && (
            <div className="mb-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
                  Who is it for?
                </label>
                <input
                  type="text"
                  placeholder="e.g., best friend, twin sister"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
                  Occasion
                </label>
                <input
                  type="text"
                  placeholder="e.g., birthday, graduation"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {OCCASION_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setOccasion(chip)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        occasion.toLowerCase() === chip.toLowerCase()
                          ? 'bg-purple-600 text-white'
                          : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
                  Hobbies &amp; Aesthetic Vibes
                </label>
                <input
                  type="text"
                  placeholder="e.g., matcha, journaling, fitness"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {VIBE_CHIPS.map((vibe) => (
                    <button
                      key={vibe}
                      type="button"
                      onClick={() => addInterestChip(vibe)}
                      className="rounded-full bg-pink-50 px-2.5 py-1 text-[11px] font-semibold text-pink-800 hover:bg-pink-100 transition"
                    >
                      + {vibe}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
                  Budget
                </label>
                <input
                  type="text"
                  placeholder="e.g., ₹500 - ₹1500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingGenerate}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 py-3.5 px-6 text-sm font-bold text-white shadow-lg hover:brightness-105 transition disabled:opacity-60"
            >
              {loadingGenerate ? 'Curating gift ideas...' : 'Generate Gift Ideas'}
            </button>
          </form>
        </section>

        {safeGifts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-purple-950">
              Curated Ideas ({safeGifts.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {safeGifts.map((gift, idx) => (
                <div
                  key={gift?._id || `${gift?.title || 'gift'}-${idx}`}
                  className="rounded-3xl bg-white/85 p-6 shadow-sm border border-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-block rounded-full bg-pink-100 text-purple-900 text-xs font-bold px-3 py-1">
                        {gift?.category || 'Gift Idea'}
                      </span>
                      <span className="text-xs font-bold text-pink-600">#{idx + 1}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      {gift?.title || 'Gift Idea'}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 mb-5">
                      {gift?.description || ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-purple-100">
                    <span className="text-sm font-extrabold text-purple-800">
                      {gift?.price || ''}
                    </span>
                    <button
                      type="button"
                      disabled={savingIndex === idx}
                      onClick={() => handleSaveGift(gift, idx)}
                      className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 transition disabled:opacity-60"
                    >
                      {savingIndex === idx ? 'Saving...' : 'Save Gift'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-purple-950">
            Your Saved Gift Vault ({safeSavedGifts.length})
          </h2>

          {safeSavedGifts.length === 0 ? (
            <div className="rounded-3xl bg-white/80 p-8 text-center border border-white">
              <p className="text-sm font-semibold text-slate-700">
                Your vault is waiting for its first gift!
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Generate ideas above and click “Save Gift” to keep them here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {safeSavedGifts.map((item, idx) => (
                <div
                  key={item?._id || `saved-${idx}`}
                  className="rounded-3xl bg-white/90 p-6 shadow-sm border border-purple-100 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block rounded-full bg-purple-100 text-purple-900 text-xs font-bold px-3 py-1 mb-3">
                      {item?.category || 'Gift Idea'}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      {item?.title || 'Saved Gift'}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 mb-4">
                      {item?.description || ''}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-purple-100 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-purple-800">
                      {item?.price || ''}
                    </span>
                    {item?.occasion && (
                      <span className="text-[11px] font-semibold text-slate-500">
                        {item.occasion}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;