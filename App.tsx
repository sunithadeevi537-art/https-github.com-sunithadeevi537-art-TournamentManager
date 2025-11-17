import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { TournamentData } from './types';
import { loadDataFromLocalStorage, saveDataToLocalStorage, isAdminLoggedIn, setAdminLoggedIn } from './utils';

import AppHeader from './components/AppHeader';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import PlayerView from './components/PlayerView';

const App: React.FC = () => {
  const [tournamentData, setTournamentData] = useState<TournamentData>(() => {
    const storedData = loadDataFromLocalStorage();
    return (
      storedData || {
        settings: null,
        players: [],
        groups: [],
        matches: [],
        isPublished: false,
      }
    );
  });
  const [isAdmin, setIsAdmin] = useState<boolean>(isAdminLoggedIn());

  // Effect to save data to localStorage whenever tournamentData changes
  useEffect(() => {
    saveDataToLocalStorage(tournamentData);
  }, [tournamentData]);

  // Handle admin login
  const handleLogin = useCallback(() => {
    setIsAdmin(true);
    setAdminLoggedIn(true);
  }, []);

  // Handle admin logout
  const handleLogout = useCallback(() => {
    setIsAdmin(false);
    setAdminLoggedIn(false);
  }, []);

  // Admin Route Protection component
  const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const navigate = useNavigate();
    useEffect(() => {
      if (!isAdmin) {
        navigate('/login');
      }
    }, [isAdmin, navigate]);
    return isAdmin ? <>{children}</> : null;
  };


  return (
    <Router>
      <AppHeader isAdmin={isAdmin} onLogout={handleLogout} tournamentData={tournamentData} />
      <main className="min-h-[calc(100vh-8rem)] pb-10">
        <Routes>
          <Route path="/" element={<PlayerView key={tournamentData.isPublished ? 'published' : 'draft'} tournamentData={tournamentData} />} />
          <Route path="/login" element={<AdminLogin onLogin={handleLogin} />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminDashboard tournamentData={tournamentData} setTournamentData={setTournamentData} />
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </main>
    </Router>
  );
};

export default App;