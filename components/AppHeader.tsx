import React from 'react';
import { Link } from 'react-router-dom';
import { TournamentData } from '../types';

interface AppHeaderProps {
  isAdmin: boolean;
  onLogout: () => void;
  tournamentData: TournamentData | null;
}

const AppHeader: React.FC<AppHeaderProps> = ({ isAdmin, onLogout, tournamentData }) => {
  const getTournamentStatus = () => {
    if (!tournamentData) return 'Draft';
    if (!tournamentData.settings || !tournamentData.settings.name) return 'Draft';
    if (!tournamentData.players.length) return 'Draft';
    if (!tournamentData.matches.length) return 'Draft';
    return tournamentData.isPublished ? 'Published' : 'Draft';
  };

  const status = getTournamentStatus();
  let statusColor = 'bg-gray-500';
  if (status === 'Published') statusColor = 'bg-green-600';
  else if (status === 'Draft') statusColor = 'bg-yellow-500';

  return (
    <header className="bg-gray-800 p-4 shadow-md sticky top-0 z-50">
      <div className="container mx-auto flex flex-col sm:flex-row justify-between items-center">
        <h1 className="text-3xl font-extrabold text-purple-400 mb-2 sm:mb-0">
          Tournament Manager
        </h1>
        <nav className="flex items-center space-x-4">
          <Link
            to="/"
            className="text-gray-300 hover:text-white px-3 py-2 rounded-md transition-colors duration-200"
          >
            Player View
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="text-gray-300 hover:text-white px-3 py-2 rounded-md transition-colors duration-200"
            >
              Admin Dashboard
            </Link>
          )}
          {isAdmin ? (
            <button
              onClick={onLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
            >
              Admin Login
            </Link>
          )}
        </nav>
      </div>
      <div className="container mx-auto text-right mt-2">
        <span className={`px-3 py-1 text-sm font-semibold rounded-full ${statusColor}`}>
          Status: {status}
        </span>
      </div>
    </header>
  );
};

export default AppHeader;
