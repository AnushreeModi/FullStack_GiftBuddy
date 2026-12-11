
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api/gifts';
const FALLBACK_IMAGE = '/images/girl-puppy.webp';

function VaultPage() {
  const navigate = useNavigate();

  const [gifts, setGifts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchSavedGifts = async () => {
      if (!user || !token) {
        navigate('/login');
        return;
      }

      try {
        setLoading(true);

        const response = await axios.get(
          `${API}/saved/${user._id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setGifts(response.data.gifts || []);
      } catch (error) {
        setMessage(
          error.response?.data?.message ||
          'Unable to load your saved gifts. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSavedGifts();
  }, [navigate, token, user?._id]);

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  const filteredGifts = gifts.filter((gift) => {
    const searchText = search.toLowerCase();

    return [
      gift.title,
      gift.category,
      gift.occasion,
      gift.recipient,
      gift.description,
    ]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(searchText));
  });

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
            Your little collection
          </p>

          <h1 className="text-3xl font-bold text-purple-800 md:text-4xl">
            My Gift Vault ♡
          </h1>

          <p className="mt-3 text-gray-600">
            All your saved gift ideas in one lovely place.
          </p>
        </div>

        <div className="mx-auto mb-8 max-w-xl">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search gifts, categories or occasions..."
            className="w-full rounded-full border border-purple-100 bg-white px-6 py-4 text-sm text-gray-700 shadow-sm outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100"
          />
        </div>

        {message && (
          <p className="mb-5 text-center text-sm font-semibold text-red-500">
            {message}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center text-purple-600">
            Loading your saved gifts...
          </p>
        ) : filteredGifts.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
            <div className="mb-4 text-5xl">🎀</div>

            <h2 className="text-xl font-bold text-purple-800">
              {gifts.length === 0
                ? 'Your Vault is waiting for gifts!'
                : 'No matching gifts found'}
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              {gifts.length === 0
                ? 'Save your favourite gift ideas and they will appear here.'
                : 'Try searching with another word.'}
            </p>

            {gifts.length === 0 && (
              <Link
                to="/generate"
                className="mt-6 inline-block rounded-full bg-purple-600 px-6 py-3 font-semibold text-white"
              >
                Explore Gift Ideas
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredGifts.map((gift) => (
              <article
                key={gift._id}
                className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br from-pink-50 to-purple-100 p-3">
                  <img
                    src={gift.imageUrl || FALLBACK_IMAGE}
                    alt={gift.title || 'Saved gift illustration'}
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

                  {gift.occasion && (
                    <p className="mt-2 text-xs text-gray-500">
                      Occasion: {gift.occasion}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default VaultPage;
