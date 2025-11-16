import React, { useState, useEffect, useCallback } from 'react';
import {
  TournamentData,
  PlayerCategory,
  TournamentType,
  Group,
  Match,
  MatchStatus,
  CategoryFixture,
  Player, // Import Player type
} from '../types';
import { generateFixtures, parseCustomFixtures, exportToCSV, getMatchHistoryEntry } from '../utils';
import MatchHistoryModal from './modals/MatchHistoryModal';

interface FixtureManagementProps {
  tournamentData: TournamentData;
  setTournamentData: React.Dispatch<React.SetStateAction<TournamentData>>;
}

const FixtureManagement: React.FC<FixtureManagementProps> = ({
  tournamentData,
  setTournamentData,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PlayerCategory | ''>('');
  const [selectedType, setSelectedType] = useState<TournamentType | ''>('');
  const [customFixtureFile, setCustomFixtureFile] = useState<File | null>(null);
  const [fixtureUploadWarnings, setFixtureUploadWarnings] = useState<string[]>([]);

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [currentMatchHistory, setCurrentMatchHistory] = useState<Match | null>(null);

  const availableCategories = tournamentData.settings?.categories || [];
  const availableTypes = tournamentData.settings?.types || [];

  // Initialize selected category/type if available
  useEffect(() => {
    if (availableCategories.length > 0 && !selectedCategory) {
      setSelectedCategory(availableCategories[0]);
    }
    if (availableTypes.length > 0 && !selectedType) {
      setSelectedType(availableTypes[0]);
    }
  }, [availableCategories, availableTypes, selectedCategory, selectedType]);

  const playersMap = new Map(tournamentData.players.map((p) => [p.id, p]));

  const handleGenerateFixtures = () => {
    if (!selectedCategory || !selectedType) {
      alert('Please select a Category and Tournament Type to generate fixtures.');
      return;
    }

    try {
      const { groups: newGroups, matches: newMatches, warnings } = generateFixtures(
        tournamentData.players,
        selectedCategory,
        selectedType,
      );

      // Filter out existing groups/matches for the same category/type
      const existingGroups = tournamentData.groups.filter(
        (g) => g.category !== selectedCategory || g.type !== selectedType,
      );
      const existingMatches = tournamentData.matches.filter(
        (m) => m.category !== selectedCategory || m.type !== selectedType,
      );

      setTournamentData((prevData) => ({
        ...prevData,
        groups: [...existingGroups, ...newGroups],
        matches: [...existingMatches, ...newMatches],
      }));
      alert(
        `Fixtures generated successfully for ${selectedCategory} ${selectedType}! ${
          warnings.length > 0 ? '\nWarnings: ' + warnings.join('\n') : ''
        }`,
      );
      if (warnings.length > 0) {
        console.warn('Fixture Generation Warnings:', warnings);
      }
    } catch (error: any) {
      alert(`Error generating fixtures: ${error.message}`);
      console.error('Fixture generation error:', error);
    }
  };

  const handleCustomFixtureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setCustomFixtureFile(e.target.files[0]);
    } else {
      setCustomFixtureFile(null);
    }
  };

  const handleUploadCustomFixtures = async () => {
    if (!customFixtureFile) {
      alert('Please select a JSON file to upload.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      if (event.target?.result) {
        try {
          const {
            groups: uploadedGroups,
            matches: uploadedMatches,
            warnings,
          } = parseCustomFixtures(event.target.result as string, tournamentData.players);

          // Clear fixtures for affected categories/types if they already exist
          const uniqueCategoriesTypes = new Set(
            uploadedMatches.map((m) => `${m.category}|${m.type}`),
          );

          let filteredExistingMatches = [...tournamentData.matches];
          let filteredExistingGroups = [...tournamentData.groups];

          uniqueCategoriesTypes.forEach((key) => {
            const [cat, type] = key.split('|');
            filteredExistingMatches = filteredExistingMatches.filter(
              (m) => !(m.category === cat && m.type === type),
            );
            filteredExistingGroups = filteredExistingGroups.filter(
              (g) => !(g.category === cat && g.type === type),
            );
          });

          setTournamentData((prevData) => ({
            ...prevData,
            groups: [...filteredExistingGroups, ...uploadedGroups],
            matches: [...filteredExistingMatches, ...uploadedMatches],
          }));

          setFixtureUploadWarnings(warnings);
          if (warnings.length > 0) {
            alert('Custom fixtures uploaded with warnings. Check console for details.');
            console.warn('Custom Fixture Upload Warnings:', warnings);
          } else {
            alert('Custom fixtures uploaded successfully!');
          }
        } catch (error: any) {
          alert(`Error parsing custom fixture JSON: ${error.message}`);
          console.error('Custom fixture parsing error:', error);
        }
      }
    };
    reader.readAsText(customFixtureFile);
    setCustomFixtureFile(null);
    (document.getElementById('customFixtureInput') as HTMLInputElement).value = '';
  };

  const updateMatch = useCallback(
    (
      matchId: string,
      player1Score: number | null,
      player2Score: number | null,
      status: MatchStatus,
      reason?: string,
    ) => {
      setTournamentData((prevData) => {
        const updatedMatches = prevData.matches.map((match) => {
          if (match.id === matchId) {
            const historyEntry = getMatchHistoryEntry(
              match,
              player1Score,
              player2Score,
              status,
              reason,
            );
            return {
              ...match,
              player1Score,
              player2Score,
              status,
              history: [...match.history, historyEntry],
            };
          }
          return match;
        });
        return { ...prevData, matches: updatedMatches };
      });
    },
    [setTournamentData],
  );

  const handleScoreChange = (
    matchId: string,
    playerNum: 1 | 2,
    value: string,
    matchStatus: MatchStatus,
  ) => {
    const score = value === '' ? null : parseInt(value, 10);
    setTournamentData((prevData) => {
      const updatedMatches = prevData.matches.map((match) => {
        if (match.id === matchId) {
          return {
            ...match,
            ...(playerNum === 1 ? { player1Score: score } : { player2Score: score }),
          };
        }
        return match;
      });
      return { ...prevData, matches: updatedMatches };
    });
  };

  const handleStatusChange = (matchId: string, newStatus: MatchStatus) => {
    const match = tournamentData.matches.find((m) => m.id === matchId);
    if (!match) return;

    let p1Score: number | null = match.player1Score;
    let p2Score: number | null = match.player2Score;
    let statusToSet: MatchStatus = newStatus;
    let reason: string | undefined;

    switch (newStatus) {
      case MatchStatus.WALKOVER_P1:
        p1Score = 1;
        p2Score = 0;
        statusToSet = MatchStatus.COMPLETED;
        reason = 'Walkover for Player 1';
        break;
      case MatchStatus.WALKOVER_P2:
        p1Score = 0;
        p2Score = 1;
        statusToSet = MatchStatus.COMPLETED;
        reason = 'Walkover for Player 2';
        break;
      case MatchStatus.DISQUALIFIED:
        p1Score = 0;
        p2Score = 0;
        statusToSet = MatchStatus.COMPLETED;
        reason = 'Match disqualified';
        break;
      case MatchStatus.COMPLETED:
        if (p1Score === null || p2Score === null) {
          alert('Scores are required for a "Completed" match.');
          return; // Prevent status change if scores are missing
        }
        break;
      case MatchStatus.SCHEDULED:
      case MatchStatus.IN_PROGRESS:
        // Clear scores if changing from completed/special status
        if (
          match.status === MatchStatus.COMPLETED ||
          match.status === MatchStatus.WALKOVER_P1 ||
          match.status === MatchStatus.WALKOVER_P2 ||
          match.status === MatchStatus.DISQUALIFIED
        ) {
          p1Score = null;
          p2Score = null;
          reason = 'Status reverted, scores cleared';
        }
        break;
      default:
        break;
    }
    updateMatch(matchId, p1Score, p2Score, statusToSet, reason);
  };

  const handleExportFixtures = () => {
    const header = ['Category', 'Type', 'Group Name', 'Player 1 ID', 'Player 1 Name', 'Player 2 ID', 'Player 2 Name'];
    const data = tournamentData.matches.map((match) => {
      const group = tournamentData.groups.find((g) => g.id === match.groupId);
      const player1 = playersMap.get(match.player1Id);
      const player2 = playersMap.get(match.player2Id);
      return [
        match.category,
        match.type,
        group?.name || 'N/A',
        // Add explicit type assertion for player1 and player2 to resolve 'unknown' type errors.
        match.player1Id,
        (player1 as Player | undefined)?.name || 'Unknown Player',
        match.player2Id,
        (player2 as Player | undefined)?.name || 'Unknown Player',
      ];
    });
    exportToCSV('fixtures.csv', [header, ...data]);
  };

  const handleExportMatchResults = () => {
    const header = [
      'Category',
      'Type',
      'Group Name',
      'Player 1 Name',
      'Player 2 Name',
      'Player 1 Score',
      'Player 2 Score',
      'Status',
    ];
    const data = tournamentData.matches.map((match) => {
      const group = tournamentData.groups.find((g) => g.id === match.groupId);
      const player1 = playersMap.get(match.player1Id);
      const player2 = playersMap.get(match.player2Id);
      return [
        match.category,
        match.type,
        group?.name || 'N/A',
        // Add explicit type assertion for player1 and player2 to resolve 'unknown' type errors.
        (player1 as Player | undefined)?.name || 'Unknown Player',
        (player2 as Player | undefined)?.name || 'Unknown Player',
        match.player1Score !== null ? String(match.player1Score) : 'N/A',
        match.player2Score !== null ? String(match.player2Score) : 'N/A',
        match.status,
      ];
    });
    exportToCSV('match_results.csv', [header, ...data]);
  };

  const getStatusClasses = (status: MatchStatus) => {
    switch (status) {
      case MatchStatus.COMPLETED:
        return 'bg-green-600';
      case MatchStatus.WALKOVER_P1:
      case MatchStatus.WALKOVER_P2:
        return 'bg-yellow-600';
      case MatchStatus.DISQUALIFIED:
        return 'bg-red-600';
      case MatchStatus.IN_PROGRESS:
        return 'bg-blue-600';
      case MatchStatus.SCHEDULED:
      default:
        return 'bg-gray-500';
    }
  };

  const openHistoryModal = (match: Match) => {
    setCurrentMatchHistory(match);
    setShowHistoryModal(true);
  };

  const closeHistoryModal = () => {
    setShowHistoryModal(false);
    setCurrentMatchHistory(null);
  };

  const groupedFixtures = tournamentData.matches.reduce(
    (acc, match) => {
      const group = tournamentData.groups.find((g) => g.id === match.groupId);
      if (!group) return acc; // Skip matches without a group (shouldn't happen with valid data)

      const key = `${match.category}|${match.type}`;
      if (!acc[key]) {
        acc[key] = { category: match.category, type: match.type, groups: {} };
      }
      if (!acc[key].groups[group.name]) {
        acc[key].groups[group.name] = { group, matches: [] };
      }
      acc[key].groups[group.name].matches.push(match);
      return acc;
    },
    {} as Record<
      string,
      { category: PlayerCategory; type: TournamentType; groups: Record<string, { group: Group; matches: Match[] }> }
    >,
  );

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
      <h2 className="text-2xl font-bold text-purple-400 mb-6">Fixture & Score Management</h2>

      {/* Fixture Generation Controls */}
      <div className="mb-8 p-4 bg-gray-700 rounded-md">
        <h3 className="text-xl font-semibold text-gray-200 mb-4">Generate Fixtures</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label htmlFor="categorySelect" className="block text-gray-300 text-sm font-bold mb-2">
              Select Category:
            </label>
            <select
              id="categorySelect"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as PlayerCategory)}
              className="w-full p-2 rounded-md bg-gray-600 text-gray-100 border border-gray-500 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
            >
              <option value="">-- Select --</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="typeSelect" className="block text-gray-300 text-sm font-bold mb-2">
              Select Tournament Type:
            </label>
            <select
              id="typeSelect"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as TournamentType)}
              className="w-full p-2 rounded-md bg-gray-600 text-gray-100 border border-gray-500 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
            >
              <option value="">-- Select --</option>
              {availableTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleGenerateFixtures}
              disabled={!selectedCategory || !selectedType || tournamentData.players.length < 4}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded w-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              Generate Fixtures
            </button>
          </div>
        </div>
        {!selectedCategory || !selectedType ? (
          <p className="text-sm text-yellow-400 mt-2">
            Please select both a category and type to enable fixture generation.
          </p>
        ) : tournamentData.players.length < 4 ? (
            <p className="text-sm text-yellow-400 mt-2">
              Need at least 4 players to generate fixtures for any given category/type.
            </p>
        ) : null}
      </div>

      {/* Upload Custom Fixtures */}
      <div className="mb-8 p-4 bg-gray-700 rounded-md">
        <h3 className="text-xl font-semibold text-gray-200 mb-4">Upload Custom Fixtures (JSON)</h3>
        <input
          type="file"
          id="customFixtureInput"
          accept=".json"
          onChange={handleCustomFixtureFileChange}
          className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 mb-4"
        />
        <button
          onClick={handleUploadCustomFixtures}
          disabled={!customFixtureFile}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          Upload JSON Fixtures
        </button>
        {fixtureUploadWarnings.length > 0 && (
          <div className="mt-4 p-3 bg-yellow-800 text-yellow-200 rounded-md text-sm">
            <h4 className="font-bold">Warnings:</h4>
            <ul className="list-disc list-inside">
              {fixtureUploadWarnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Fixtures Display & Score Management */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-gray-200 mb-4">Current Fixtures & Scores</h3>
        {Object.keys(groupedFixtures).length === 0 ? (
          <p className="text-gray-400">No fixtures generated or uploaded yet.</p>
        ) : (
          <div className="space-y-8">
            {Object.values(groupedFixtures).map(
              (
                categoryTypeData: {
                  category: PlayerCategory;
                  type: TournamentType;
                  groups: Record<string, { group: Group; matches: Match[] }>;
                },
              ) => (
                <div
                  key={`${categoryTypeData.category}|${categoryTypeData.type}`}
                  className="border border-gray-600 rounded-lg p-4 bg-gray-700"
                >
                  <h4 className="text-lg font-bold text-purple-300 mb-4">
                    {categoryTypeData.category} - {categoryTypeData.type}
                  </h4>
                  <div className="space-y-6">
                    {Object.values(categoryTypeData.groups).map(
                      (
                        groupData: { group: Group; matches: Match[] }, // Explicitly type groupData
                      ) => (
                        <div key={groupData.group.id} className="border border-gray-500 rounded-md p-3 bg-gray-600">
                          <h5 className="text-md font-semibold text-gray-100 mb-3">
                            {groupData.group.name} (Players:{' '}
                            {groupData.group.playerIds.map(id => (playersMap.get(id) as Player | undefined)?.name || 'Unknown').join(', ')})
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-500">
                              <thead className="bg-gray-500">
                                <tr>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Match
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    P1 Name
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    P2 Name
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    P1 Score
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    P2 Score
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Status
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    History
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-600">
                                {groupData.matches.map((match) => {
                                  // Add explicit type assertion for p1 and p2 to resolve 'unknown' type errors.
                                  const p1 = playersMap.get(match.player1Id) as Player | undefined;
                                  const p2 = playersMap.get(match.player2Id) as Player | undefined;
                                  return (
                                    <tr key={match.id} className="hover:bg-gray-500 transition-colors duration-200">
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p1?.name || 'Unknown'} vs {p2?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p1?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p2?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <input
                                          type="number"
                                          min="0"
                                          className="w-16 p-1 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-1 focus:ring-purple-500"
                                          value={match.player1Score !== null ? match.player1Score : ''}
                                          onChange={(e) =>
                                            handleScoreChange(match.id, 1, e.target.value, match.status)
                                          }
                                          disabled={
                                            match.status === MatchStatus.WALKOVER_P1 ||
                                            match.status === MatchStatus.WALKOVER_P2 ||
                                            match.status === MatchStatus.DISQUALIFIED
                                          }
                                        />
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <input
                                          type="number"
                                          min="0"
                                          className="w-16 p-1 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-1 focus:ring-purple-500"
                                          value={match.player2Score !== null ? match.player2Score : ''}
                                          onChange={(e) =>
                                            handleScoreChange(match.id, 2, e.target.value, match.status)
                                          }
                                          disabled={
                                            match.status === MatchStatus.WALKOVER_P1 ||
                                            match.status === MatchStatus.WALKOVER_P2 ||
                                            match.status === MatchStatus.DISQUALIFIED
                                          }
                                        />
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <select
                                          className={`p-1 rounded-md text-white border border-gray-600 ${getStatusClasses(
                                            match.status,
                                          )}`}
                                          value={match.status}
                                          onChange={(e) =>
                                            handleStatusChange(match.id, e.target.value as MatchStatus)
                                          }
                                        >
                                          {Object.values(MatchStatus).map((status) => (
                                            <option key={status} value={status}>
                                              {status}
                                            </option>
                                          ))}
                                        </select>
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                    <button
                                      onClick={() => openHistoryModal(match)}
                                      className="text-blue-400 hover:text-blue-600 text-sm"
                                    >
                                      View
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Export */}
      <div className="p-4 bg-gray-700 rounded-md flex flex-wrap gap-4">
        <h3 className="text-xl font-semibold text-gray-200 w-full mb-2">Export Data</h3>
        <button
          onClick={handleExportFixtures}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
        >
          Export Fixtures (CSV)
        </button>
        <button
          onClick={handleExportMatchResults}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
        >
          Export Match Results (CSV)
        </button>
      </div>
      {showHistoryModal && currentMatchHistory && (
        <MatchHistoryModal
          history={currentMatchHistory.history}
          // Add explicit type assertion for players retrieved from map to resolve 'unknown' type errors.
          matchName={`${(playersMap.get(currentMatchHistory.player1Id) as Player | undefined)?.name || 'Unknown'} vs ${(playersMap.get(currentMatchHistory.player2Id) as Player | undefined)?.name || 'Unknown'}`}
          onClose={closeHistoryModal}
        />
      )}
    </div>
  );
};

export default FixtureManagement;