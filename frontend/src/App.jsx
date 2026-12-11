
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import GeneratePage from './pages/GeneratePage';
import ResultsPage from './pages/ResultsPage';
import VaultPage from './pages/VaultPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/generate" element={<GeneratePage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/vault" element={<VaultPage />} />

        <Route path="/dashboard" element={<Navigate to="/generate" replace />} />
        <Route path="*" element={<Navigate to="/generate" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
