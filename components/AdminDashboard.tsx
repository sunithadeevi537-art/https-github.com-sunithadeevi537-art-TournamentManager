import React, { useState, useEffect } from 'react';
import { TournamentData, TournamentSettings } from '../types';
import TournamentSetup from './TournamentSetup';
import PlayerManagement from './PlayerManagement';
import FixtureManagement from './FixtureManagement';

interface AdminDashboardProps {
  tournamentData: TournamentData;
  setTournamentData: React.Dispatch<React.SetStateAction<TournamentData>>;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ tournamentData, setTournamentData }) => {
  const [publishing, setPublishing] = useState(false);

  const handleSaveSettings = (settings: TournamentSettings) => {
    setTournamentData((prevData) => ({
      ...prevData,
      settings: settings,
    }));
  };

  const isPublishDisabled =
    !tournamentData.settings?.name ||
    tournamentData.settings.types.length === 0 ||
    tournamentData.settings.categories.length === 0 ||
    tournamentData.players.length === 0 ||
    tournamentData.matches.length === 0;

  const publishTooltip = isPublishDisabled
    ? 'Cannot publish: Tournament name, types, categories, players, and fixtures are all required.'
    : 'Publish the tournament to make it visible to players.';

  const handlePublishTournament = () => {
    if (confirm('Are you sure you want to publish the tournament? Once published, it will be visible to all players.')) {
      setPublishing(true);
      // Simulate API call or processing time
      setTimeout(() => {
        setTournamentData((prevData) => ({
          ...prevData,
          isPublished: true,
        }));
        setPublishing(false);
        alert('Tournament published successfully!');
      }, 1500); // 1.5 seconds delay
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8">
      <h1 className="text-4xl font-extrabold text-purple-400 mb-8 text-center">Admin Dashboard</h1>

      <TournamentSetup
        initialSettings={tournamentData.settings}
        onSave={handleSaveSettings}
      />
      <PlayerManagement tournamentData={tournamentData} setTournamentData={setTournamentData} />
      <FixtureManagement tournamentData={tournamentData} setTournamentData={setTournamentData} />

      {/* Publish Tournament Section */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8 sticky bottom-4 z-40">
        <h2 className="text-2xl font-bold text-purple-400 mb-4">Publish Tournament</h2>
        <div className="relative inline-block w-full">
            <button
                onClick={handlePublishTournament}
                disabled={isPublishDisabled || publishing || tournamentData.isPublished}
                className={`w-full py-3 px-6 rounded-md text-white font-bold transition-colors duration-200
                          ${isPublishDisabled || tournamentData.isPublished
                              ? 'bg-gray-500 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-700'
                          } ${publishing ? 'animate-pulse' : ''}`}
                title={publishTooltip}
            >
                {publishing ? 'Publishing...' : tournamentData.isPublished ? 'Tournament Published' : 'Publish Tournament to Players'}
            </button>
            {isPublishDisabled && (
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-max p-2 bg-gray-700 text-gray-200 text-sm rounded-md shadow-lg z-50">
                    {publishTooltip}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
