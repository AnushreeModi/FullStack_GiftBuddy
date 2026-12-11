
import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function GoogleSignInButton() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleSuccess = async (response) => {
    try {
      setError('');

      const res = await axios.post(
        'http://localhost:5000/api/auth/google',
        {
          credential: response.credential,
        }
      );

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      navigate('/generate', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Google sign-in failed. Please try again.'
      );
    }
  };

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px flex-1 bg-purple-200"></div>
        <span className="text-xs text-slate-500 font-semibold">
          OR CONTINUE WITH
        </span>
        <div className="h-px flex-1 bg-purple-200"></div>
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => setError('Google sign-in was unsuccessful.')}
          theme="outline"
          shape="pill"
          size="large"
          text="continue_with"
        />
      </div>

      {error && (
        <p className="mt-3 text-center text-xs font-semibold text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
