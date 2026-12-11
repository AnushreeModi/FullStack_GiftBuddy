
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api/gifts';

const occasions = [
  'Birthday',
  'Anniversary',
  'Graduation',
  'Thank You',
  'Just Because'
];

const hobbies = [
  'Cozy & Aesthetic',
  'Art & Stationery',
  'Tech & Desk',
  'Foodie Treats',
  'Sentimental'
];

const budgets = [
  'Under ₹500',
  '₹500 - ₹1,500',
  '₹1,500 - ₹3,000',
  '₹3,000+'
];

const getDraft = () => {
  try {
    return JSON.parse(sessionStorage.getItem('giftBuddyDraft')) || {};
  } catch {
    return {};
  }
};

export default function GeneratePage() {
  const navigate = useNavigate();
  const draft = getDraft();

  const [user, setUser] = useState(null);
  const [recipient, setRecipient] = useState(draft.recipient || '');
  const [occasion, setOccasion] = useState(draft.occasion || '');
  const [interests, setInterests] = useState(draft.interests || '');
  const [budget, setBudget] = useState(draft.budget || '₹500 - ₹1,500');

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user'));

      if (!savedUser?._id && !savedUser?.id && !savedUser?.userId) {
        navigate('/login', { replace: true });
        return;
      }

      setUser(savedUser);
    } catch {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Automatically preserve form values when navigating away.
  useEffect(() => {
    sessionStorage.setItem(
      'giftBuddyDraft',
      JSON.stringify({ recipient, occasion, interests, budget })
    );
  }, [recipient, occasion, interests, budget]);

  const toggleHobby = (hobby) => {
    const current = interests
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);

    const exists = current.some(
      item => item.toLowerCase() === hobby.toLowerCase()
    );

    const updated = exists
      ? current.filter(item => item.toLowerCase() !== hobby.toLowerCase())
      : [...current, hobby];

    setInterests(updated.join(', '));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!recipient.trim()) newErrors.recipient = 'Please enter who the gift is for.';
    if (!occasion.trim()) newErrors.occasion = 'Please select an occasion.';
    if (!interests.trim()) newErrors.interests = 'Please select at least one interest.';
    if (!budget.trim()) newErrors.budget = 'Please select a budget.';

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validateForm()) return;

    setLoading(true);

    const formData = {
      recipient: recipient.trim(),
      occasion: occasion.trim(),
      interests: interests.trim(),
      budget
    };

    sessionStorage.setItem('giftBuddyDraft', JSON.stringify(formData));

    try {
      const response = await axios.post(`${API}/generate`, formData);

      const gifts = response.data?.gifts || [];

      if (!gifts.length) {
        setServerError('No gift ideas were returned. Please try again.');
        return;
      }

      sessionStorage.setItem(
        'giftBuddyResult',
        JSON.stringify({ formData, gifts })
      );

      navigate('/results');
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
        'Unable to generate gift ideas. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    sessionStorage.removeItem('giftBuddyDraft');
    sessionStorage.removeItem('giftBuddyResult');
    navigate('/login', { replace: true });
  };

  const inputClass = (field) =>
    `w-full rounded-2xl border bg-white px-4 py-3 text-sm outline-none transition
    ${errors[field] ? 'border-red-400 ring-2 ring-red-100' : 'border-purple-200 focus:border-purple-500'}`;

  return (
    <div className="min-h-screen text-slate-800">
      <header className="border-b border-white bg-white/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <span className="text-xl font-extrabold text-purple-950">
              🎁 GiftBuddy
            </span>

            <nav className="flex gap-2 text-sm font-bold">
              <Link to="/generate" className="rounded-xl bg-purple-600 px-4 py-2 text-white">
                Generate
              </Link>

              <Link to="/vault" className="rounded-xl bg-purple-50 px-4 py-2 text-purple-900 hover:bg-purple-100">
                Saved Vault
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm font-semibold">
              Hi, {user?.name || 'Gift Lover'} ✨
            </span>

            <button onClick={logout} className="rounded-xl border border-purple-200 px-4 py-2 text-sm font-bold text-purple-900 hover:bg-purple-50">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <section className="rounded-[2rem] bg-white/90 p-6 sm:p-10 shadow-xl border border-white">
          <div className="mb-8 text-center">
            <span className="inline-block rounded-full bg-pink-100 px-4 py-1 text-xs font-bold text-pink-700 mb-3">
              ✨ PERSONALIZED GIFT FINDER
            </span>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-purple-950">
              Let's Find the Perfect Gift!
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Tell us a little about the person and we'll find something special.
            </p>
          </div>

          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
              ⚠️ {serverError}
            </div>
          )}

          <form onSubmit={handleGenerate} noValidate className="space-y-7">
            <div>
              <label className="mb-2 block text-sm font-bold text-purple-900">
                01. WHO IS IT FOR?
              </label>

              <input
                value={recipient}
                onChange={e => {
                  setRecipient(e.target.value);
                  setErrors(prev => ({ ...prev, recipient: '' }));
                }}
                placeholder="e.g. Best friend, Mother, Brother..."
                className={inputClass('recipient')}
              />

              {errors.recipient && (
                <p className="mt-1 text-xs font-semibold text-red-600">⚠ {errors.recipient}</p>
              )}
            </div>

            <div>
              <label className="mb-3 block text-sm font-bold text-purple-900">
                02. WHAT IS THE OCCASION?
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {occasions.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setOccasion(item);
                      setErrors(prev => ({ ...prev, occasion: '' }));
                    }}
                    className={`rounded-2xl border p-4 text-sm font-bold transition hover:-translate-y-1
                    ${occasion === item
                      ? 'border-purple-600 bg-purple-600 text-white shadow-lg'
                      : 'border-purple-100 bg-purple-50 text-purple-900 hover:border-purple-400'}`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <input
                value={occasion}
                onChange={e => {
                  setOccasion(e.target.value);
                  setErrors(prev => ({ ...prev, occasion: '' }));
                }}
                placeholder="Or type another occasion..."
                className={`${inputClass('occasion')} mt-3`}
              />

              {errors.occasion && (
                <p className="mt-1 text-xs font-semibold text-red-600">⚠ {errors.occasion}</p>
              )}
            </div>

            <div>
              <label className="mb-3 block text-sm font-bold text-purple-900">
                03. HOBBIES & AESTHETIC VIBES
              </label>

              <div className="flex flex-wrap gap-3">
                {hobbies.map(item => {
                  const selected = interests
                    .split(',')
                    .map(x => x.trim().toLowerCase())
                    .includes(item.toLowerCase());

                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        toggleHobby(item);
                        setErrors(prev => ({ ...prev, interests: '' }));
                      }}
                      className={`rounded-full border px-4 py-2 text-sm font-bold transition
                      ${selected
                        ? 'border-pink-600 bg-pink-600 text-white'
                        : 'border-pink-100 bg-pink-50 text-pink-800 hover:bg-pink-100'}`}
                    >
                      {selected ? '✓ ' : '+ '}{item}
                    </button>
                  );
                })}
              </div>

              <textarea
                value={interests}
                onChange={e => {
                  setInterests(e.target.value);
                  setErrors(prev => ({ ...prev, interests: '' }));
                }}
                rows={2}
                placeholder="Select above or type interests separated by commas..."
                className={`${inputClass('interests')} mt-3 resize-y`}
              />

              {errors.interests && (
                <p className="mt-1 text-xs font-semibold text-red-600">⚠ {errors.interests}</p>
              )}
            </div>

            <div>
              <label className="mb-3 block text-sm font-bold text-purple-900">
                04. SELECT YOUR BUDGET
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {budgets.map(item => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setBudget(item);
                      setErrors(prev => ({ ...prev, budget: '' }));
                    }}
                    className={`rounded-2xl border p-4 text-sm font-bold transition hover:-translate-y-1
                    ${budget === item
                      ? 'border-pink-600 bg-pink-600 text-white shadow-lg'
                      : 'border-pink-100 bg-white text-purple-900 hover:border-pink-400'}`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {errors.budget && (
                <p className="mt-1 text-xs font-semibold text-red-600">⚠ {errors.budget}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 py-4 text-base font-extrabold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60"
            >
              {loading ? '✨ Finding perfect gifts...' : 'Generate Gift Ideas →'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
