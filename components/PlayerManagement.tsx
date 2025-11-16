import React, { useState, useEffect } from 'react';
import { Player, PlayerCategory, TournamentData, TournamentType } from '../types';
import { generateUUID, parseCSV, exportToCSV, mapCategoryString } from '../utils';

interface PlayerManagementProps {
  tournamentData: TournamentData;
  setTournamentData: React.Dispatch<React.SetStateAction<TournamentData>>;
}

const PlayerManagement: React.FC<PlayerManagementProps> = ({ tournamentData, setTournamentData }) => {
  const [playerName, setPlayerName] = useState('');
  const [playerMobile, setPlayerMobile] = useState('');
  const [playerCategories, setPlayerCategories] = useState<PlayerCategory[]>([]);
  const [feePaid, setFeePaid] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvUploadWarnings, setCsvUploadWarnings] = useState<string[]>([]);

  const availableCategories = tournamentData.settings?.categories || [];

  const handleCategoryChange = (category: PlayerCategory) => {
    setPlayerCategories((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category);
      } else {
        if (prev.length < 2) {
          return [...prev, category];
        } else {
          alert('A player can participate in a maximum of 2 categories.');
          return prev;
        }
      }
    });
  };

  const resetForm = () => {
    setPlayerName('');
    setPlayerMobile('');
    setPlayerCategories([]);
    setFeePaid(false);
    setEditingPlayerId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !playerMobile.trim() || playerCategories.length === 0) {
      alert('All fields are required and at least one category must be selected.');
      return;
    }

    setTournamentData((prevData) => {
      const updatedPlayers = editingPlayerId
        ? prevData.players.map((p) =>
            p.id === editingPlayerId
              ? { ...p, name: playerName, mobile: playerMobile, categories: playerCategories, feePaid }
              : p,
          )
        : [
            ...prevData.players,
            { id: generateUUID(), name: playerName, mobile: playerMobile, categories: playerCategories, feePaid },
          ];
      return { ...prevData, players: updatedPlayers };
    });
    resetForm();
  };

  const handleEdit = (player: Player) => {
    setPlayerName(player.name);
    setPlayerMobile(player.mobile);
    setPlayerCategories(player.categories);
    setFeePaid(player.feePaid);
    setEditingPlayerId(player.id);
    // Scroll to form
    document.getElementById('add-player-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDelete = (playerId: string) => {
    if (confirm('Are you sure you want to delete this player? This will also remove them from any generated fixtures.')) {
      setTournamentData((prevData) => {
        const remainingPlayers = prevData.players.filter((p) => p.id !== playerId);
        const updatedMatches = prevData.matches.filter(
          (m) => m.player1Id !== playerId && m.player2Id !== playerId,
        );
        const updatedGroups = prevData.groups.map(group => ({
            ...group,
            playerIds: group.playerIds.filter(id => id !== playerId)
        })).filter(group => group.playerIds.length > 0);

        return {
          ...prevData,
          players: remainingPlayers,
          matches: updatedMatches,
          groups: updatedGroups,
        };
      });
    }
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setCsvFile(e.target.files[0]);
    } else {
      setCsvFile(null);
    }
  };

  const handleUploadCsv = async () => {
    if (!csvFile) {
      alert('Please select a CSV file to upload.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      if (event.target?.result) {
        try {
          const { players: newPlayersFromCsv, warnings: parsingWarnings } = parseCSV(
            event.target.result as string,
          );
          // Initialize warnings array outside the state updater to collect all warnings
          const collectedWarnings: string[] = [...parsingWarnings];

          setTournamentData((prevData) => {
            const currentPlayers = prevData.players;
            const playersToAdd: Player[] = [];

            for (const newPlayer of newPlayersFromCsv) {
              let isNewCombination = true;
              for (const existingPlayer of currentPlayers) {
                  // A new player entry is added if MobileNumber + Category combination doesn't exist
                  const existingCategories = existingPlayer.categories.join(',');
                  const newPlayerCategories = newPlayer.categories.join(',');

                  if (existingPlayer.mobile === newPlayer.mobile && existingCategories === newPlayerCategories) {
                      isNewCombination = false;
                      collectedWarnings.push(`Skipping existing player: ${newPlayer.name} (${newPlayer.mobile}) for categories ${newPlayerCategories}.`);
                      break;
                  }
              }

              if (isNewCombination) {
                  playersToAdd.push(newPlayer);
              }
            }

            const updatedPlayers = [...currentPlayers, ...playersToAdd];

            // Check for categories with more than 50 players AFTER updating players
            if (prevData.settings?.categories) {
                for (const cat of prevData.settings.categories) {
                    const count = updatedPlayers.filter(p => p.categories.includes(cat)).length;
                    if (count > 50) {
                        collectedWarnings.push(`Warning: Category "${cat}" now has ${count} players. This may affect fixture generation.`);
                    }
                }
            }

            return {
              ...prevData,
              players: updatedPlayers,
            };
          }); // End of setTournamentData

          // After setTournamentData has completed and potentially accumulated more warnings,
          // update the state for display.
          setCsvUploadWarnings(collectedWarnings);
          if (collectedWarnings.length > 0) {
            alert('CSV upload completed with warnings. Check the console for details.');
            console.warn('CSV Upload Warnings:', collectedWarnings);
          } else {
            alert('Players uploaded successfully from CSV!');
          }
        } catch (error: any) {
          alert(`Error parsing CSV: ${error.message}`);
          console.error('CSV parsing error:', error);
        }
      }
    };
    reader.readAsText(csvFile);
    setCsvFile(null); // Clear the file input
    (document.getElementById('csvFileInput') as HTMLInputElement).value = '';
  };

  const handleExportPlayers = () => {
    const header = ['Player ID', 'Name', 'Mobile Number', 'Category 1', 'Category 2', 'Fee Paid'];
    const data = tournamentData.players.map((p) => [
      p.id,
      p.name,
      p.mobile,
      p.categories[0] || '',
      p.categories[1] || '',
      p.feePaid ? 'Y' : 'N',
    ]);
    exportToCSV('players.csv', [header, ...data]);
  };

  // Group players by mobile number for display
  const groupedPlayers = tournamentData.players.reduce(
    (acc, player) => {
      if (!acc[player.mobile]) {
        acc[player.mobile] = [];
      }
      acc[player.mobile].push(player);
      return acc;
    },
    {} as Record<string, Player[]>,
  );

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
      <h2 className="text-2xl font-bold text-purple-400 mb-6">Player Management</h2>

      {/* Add Player Form */}
      <form onSubmit={handleSubmit} className="mb-8 p-4 bg-gray-700 rounded-md" id="add-player-form">
        <h3 className="text-xl font-semibold text-gray-200 mb-4">
          {editingPlayerId ? 'Edit Player' : 'Add New Player'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="mb-4">
            <label htmlFor="playerName" className="block text-gray-300 text-sm font-bold mb-2">
              Player Name:
            </label>
            <input
              type="text"
              id="playerName"
              className="w-full p-2 rounded-md bg-gray-600 text-gray-100 border border-gray-500 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="playerMobile" className="block text-gray-300 text-sm font-bold mb-2">
              Mobile Number:
            </label>
            <input
              type="text"
              id="playerMobile"
              className="w-full p-2 rounded-md bg-gray-600 text-gray-100 border border-gray-500 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={playerMobile}
              onChange={(e) => setPlayerMobile(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="mb-4">
          <label className="block text-gray-300 text-sm font-bold mb-2">Categories (Max 2):</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {availableCategories.length === 0 ? (
              <p className="text-gray-400 col-span-full">
                Please define player categories in Tournament Setup first.
              </p>
            ) : (
              availableCategories.map((cat) => (
                <label key={cat} className="flex items-center space-x-2 text-gray-100">
                  <input
                    type="checkbox"
                    className="form-checkbox h-4 w-4 text-purple-600 bg-gray-900 border-gray-500 rounded"
                    checked={playerCategories.includes(cat)}
                    onChange={() => handleCategoryChange(cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))
            )}
          </div>
        </div>
        <div className="mb-6 flex items-center space-x-2">
          <input
            type="checkbox"
            id="feePaid"
            className="form-checkbox h-4 w-4 text-purple-600 bg-gray-900 border-gray-500 rounded"
            checked={feePaid}
            onChange={(e) => setFeePaid(e.target.checked)}
          />
          <label htmlFor="feePaid" className="text-gray-300 text-sm font-bold">
            Fee Paid
          </label>
        </div>
        <div className="flex space-x-4">
          <button
            type="submit"
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
          >
            {editingPlayerId ? 'Update Player' : 'Add Player'}
          </button>
          {editingPlayerId && (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* CSV Upload */}
      <div className="mb-8 p-4 bg-gray-700 rounded-md">
        <h3 className="text-xl font-semibold text-gray-200 mb-4">Upload Players via CSV</h3>
        <input
          type="file"
          id="csvFileInput"
          accept=".csv"
          onChange={handleCsvFileChange}
          className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 mb-4"
        />
        <button
          onClick={handleUploadCsv}
          disabled={!csvFile}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          Upload CSV
        </button>
        {csvUploadWarnings.length > 0 && (
          <div className="mt-4 p-3 bg-yellow-800 text-yellow-200 rounded-md text-sm">
            <h4 className="font-bold">Warnings:</h4>
            <ul className="list-disc list-inside">
              {csvUploadWarnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Player List Table */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-gray-200 mb-4">Registered Players ({tournamentData.players.length})</h3>
        {Object.keys(groupedPlayers).length === 0 ? (
          <p className="text-gray-400">No players registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full bg-gray-700 rounded-lg shadow-md">
              <thead className="bg-gray-600">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Mobile Number
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Player Name(s) & Categories
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Fee Paid
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-600">
                {Object.entries(groupedPlayers).map(([mobile, playerList]: [string, Player[]]) => (
                  <tr key={mobile} className="hover:bg-gray-600 transition-colors duration-200">
                    <td className="px-4 py-3 whitespace-nowrap text-gray-200 font-semibold">
                      {mobile}
                    </td>
                    <td className="px-4 py-3">
                      {playerList.map((player, idx) => (
                        <div key={player.id} className="flex items-center space-x-2 mb-1 last:mb-0">
                          <span className="text-gray-100">{player.name}</span>
                          <span className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded-full">
                            {player.categories.join(', ')}
                          </span>
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {playerList.every(p => p.feePaid) ? (
                        <span className="text-green-400 font-semibold flex items-center">
                            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            Yes
                        </span>
                      ) : playerList.some(p => p.feePaid) ? (
                         <span className="text-yellow-400 font-semibold flex items-center">
                            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                            Partial
                        </span>
                      ) : (
                        <span className="text-red-400 font-semibold flex items-center">
                            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            No
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                        {playerList.map((player, idx) => (
                            <div key={player.id} className="flex space-x-2 mb-1 last:mb-0">
                                <button
                                    onClick={() => handleEdit(player)}
                                    className="text-indigo-400 hover:text-indigo-600 transition-colors duration-200"
                                >
                                    Edit ({player.categories[0]})
                                </button>
                                <button
                                    onClick={() => handleDelete(player.id)}
                                    className="text-red-400 hover:text-red-600 transition-colors duration-200"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Export Player Data */}
      <div className="p-4 bg-gray-700 rounded-md">
        <h3 className="text-xl font-semibold text-gray-200 mb-4">Export Player Data</h3>
        <button
          onClick={handleExportPlayers}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
        >
          Export All Players to CSV
        </button>
      </div>
    </div>
  );
};

export default PlayerManagement;