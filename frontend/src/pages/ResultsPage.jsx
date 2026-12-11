
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api/gifts';

const FALLBACK_IMAGE = '/images/girl-puppy.webp';

function ResultsPage() {
  const navigate = useNavigate();

  const [gifts, setGifts] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [savingId, setSavingId] = useState('');
  const [message, setMessage] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const storedResult = sessionStorage.getItem('giftBuddyResult');

    if (!storedResult) {
      navigate('/generate');
      return;
    }

    try {
      const result = JSON.parse(storedResult);
      setGifts(Array.isArray(result.gifts) ? result.gifts : []);
    } catch {
      setGifts([]);
      setMessage('Unable to load your gift suggestions. Please generate again.');
    }
  }, [navigate]);

  const saveGift = async (gift) => {
    if (!user || !token) {
      navigate('/login');
      return;
    }

    const giftId = gift._id || gift.title;

    if (savedIds.includes(giftId)) return;

    try {
      setSavingId(giftId);
      setMessage('');

      const storedResult = JSON.parse(
        sessionStorage.getItem('giftBuddyResult') || '{}'
      );

      await axios.post(
        `${API}/save`,
        {
          recipient: storedResult.recipient || '',
          occasion: storedResult.occasion || '',
          interests: storedResult.interests || '',
          budget: storedResult.budget || '',
          title: gift.title,
          category: gift.category || 'General',
          price: gift.price || '',
          description: gift.description || '',
          imageUrl: gift.imageUrl || FALLBACK_IMAGE,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSavedIds((previous) => [...previous, giftId]);
      setMessage('Gift saved to your Vault!');
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Could not save this gift. Please try again.'
      );
    } finally {
      setSavingId('');
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 px-4 py-6">
      <header className="mx-auto mb-8 flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <Link to="/generate" className="text-2xl font-bold text-purple-700">
          Gift Buddy
        </Link>

        <nav className="flex flex-wrap items-center gap-3 text-sm font-semibold">
          <Link
            to="/generate"
            className="rounded-full bg-white px-5 py-2 text-purple-700 shadow-sm"
          >
            Generate Gifts
          </Link>

          <Link
            to="/vault"
            className="rounded-full bg-purple-600 px-5 py-2 text-white shadow-sm"
          >
            My Vault
          </Link>

          <button
            onClick={logout}
            className="rounded-full border border-purple-200 bg-white px-5 py-2 text-purple-700"
          >
            Logout
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl">
        <div className="mb-8 text-center">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-pink-500">
            A little something special
          </p>

          <h1 className="text-3xl font-bold text-purple-800 md:text-4xl">
            Your Gift Ideas ✨
          </h1>

          <p className="mt-3 text-gray-600">
            Thoughtful suggestions picked specially for your occasion.
          </p>
        </div>

        {message && (
          <p className="mb-5 text-center text-sm font-semibold text-purple-700">
            {message}
          </p>
        )}

        {gifts.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
            <p className="text-gray-600">
              No gift ideas are available right now.
            </p>
            <Link
              to="/generate"
              className="mt-5 inline-block rounded-full bg-purple-600 px-6 py-3 font-semibold text-white"
            >
              Generate Again
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {gifts.map((gift, index) => {
              const giftId = gift._id || gift.title || index;
              const isSaved = savedIds.includes(giftId);

              return (
                <article
                  key={`${giftId}-${index}`}
                  className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-pink-50 to-purple-100 p-3">
                    <img
                      src={gift.imageUrl || FALLBACK_IMAGE}
                      alt={gift.title || 'Gift illustration'}
                      className="h-full w-full rounded-2xl object-contain"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>

                  <div className="p-5">
                    <span className="inline-block rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-600">
                      {gift.category || 'Gift Idea'}
                    </span>

                    <h2 className="mt-3 text-lg font-bold text-gray-800">
                      {gift.title}
                    </h2>

                    <p className="mt-2 min-h-16 text-sm leading-6 text-gray-600">
                      {gift.description}
                    </p>

                    <p className="mt-3 font-bold text-purple-700">
                      {gift.price || 'Price not available'}
                    </p>

                    <button
                      onClick={() => saveGift(gift)}
                      disabled={isSaved || savingId === giftId}
                      className={`mt-4 w-full rounded-full px-4 py-3 text-sm font-semibold transition ${
                        isSaved
                          ? 'cursor-not-allowed bg-pink-100 text-pink-600'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                      }`}
                    >
                      {isSaved
                        ? '✓ Saved to Vault'
                        : savingId === giftId
                        ? 'Saving...'
                        : '♡ Save to My Vault'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 flex justify-center">
          <Link
            to="/generate"
            className="rounded-full border border-purple-300 bg-white px-7 py-3 font-semibold text-purple-700 shadow-sm hover:bg-purple-50"
          >
            ← Generate New Gifts
          </Link>
        </div>
      </main>
    </div>
  );
}

export default ResultsPage;
