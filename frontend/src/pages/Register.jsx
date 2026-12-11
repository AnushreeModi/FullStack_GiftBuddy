import GoogleSignInButton from '../components/GoogleSignInButton';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in your name, email, and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('http://localhost:5000/api/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
      });

      const userData = res?.data?.user || res?.data;
      const userId = userData?._id || userData?.id || userData?.userId;

      if (userData && userId) {
        localStorage.setItem('user', JSON.stringify({ ...userData, _id: userId }));
        localStorage.setItem('token', res.data.token);
        navigate('/generate', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 text-slate-800">
      <div className="w-full max-w-md rounded-[2rem] bg-white/85 backdrop-blur-xl p-7 sm:p-9 shadow-xl border border-white">
        <div className="text-center mb-7">
          <span className="inline-block rounded-full bg-pink-100 px-3.5 py-1 text-xs font-bold text-purple-900 mb-3">
            Join GiftBuddy
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Create Your Account
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Start generating personalized gift ideas in ₹ and saving favorites.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
              Name
            </label>
            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
              Email
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-purple-900/80 mb-1.5">
              Password
            </label>
            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-purple-200 bg-white px-4 py-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 py-3.5 px-6 text-sm font-bold text-white shadow-lg hover:brightness-105 transition disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form><GoogleSignInButton />

        <p className="mt-6 text-center text-xs sm:text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-purple-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}