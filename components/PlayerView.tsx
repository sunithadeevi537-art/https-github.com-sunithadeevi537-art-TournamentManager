import React, { useState, useMemo } from 'react';
import { TournamentData, PlayerCategory, MatchStatus, TournamentType, Player, Group, Match } from '../types';

interface PlayerViewProps {
  tournamentData: TournamentData | null;
}

const PlayerView: React.FC<PlayerViewProps> = ({ tournamentData }) => {
  const [playerSearchTerm, setPlayerSearchTerm] = useState('');
  const [playerCategoryFilter, setPlayerCategoryFilter] = useState<PlayerCategory | ''>('');
  const [matchCategoryFilter, setMatchCategoryFilter] = useState<PlayerCategory | ''>('');
  const [matchTypeFilter, setMatchTypeFilter] = useState<TournamentType | ''>('');
  const [matchGroupFilter, setMatchGroupFilter] = useState<string | ''>('');

  if (!tournamentData || !tournamentData.isPublished) {
    return (
      <div className="container mx-auto p-4 md:p-8 text-center py-20">
        <h1 className="text-4xl font-extrabold text-purple-400 mb-6">Tournament Not Published</h1>
        <p className="text-xl text-gray-300">
          The administrator needs to set up and publish the tournament before it can be viewed here.
        </p>
        <p className="text-lg text-gray-400 mt-4">Please check back later!</p>
      </div>
    );
  }

  const { settings, players, matches, groups } = tournamentData;
  const playersMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  // Group players by mobile number for display
  const groupedPlayers = useMemo(() => {
    return players.reduce(
      (acc, player) => {
        if (!acc[player.mobile]) {
          acc[player.mobile] = [];
        }
        acc[player.mobile].push(player);
        return acc;
      },
      {} as Record<string, Player[]>,
    );
  }, [players]);

  // Filtered players for display
  const filteredGroupedPlayers = useMemo(() => {
    return Object.entries(groupedPlayers).filter(([mobile, playerList]: [string, Player[]]) => {
      const matchesSearch =
        playerSearchTerm.trim() === '' ||
        mobile.includes(playerSearchTerm.trim()) ||
        playerList.some((p) => p.name.toLowerCase().includes(playerSearchTerm.trim().toLowerCase()));

      const matchesCategory =
        playerCategoryFilter === '' ||
        playerList.some((p) => p.categories.includes(playerCategoryFilter));
      return matchesSearch && matchesCategory;
    });
  }, [groupedPlayers, playerSearchTerm, playerCategoryFilter]);

  // Grouped and filtered matches for display
  const groupedFixtures = useMemo(() => {
    return matches.reduce(
      (acc, match) => {
        const group = groups.find((g) => g.id === match.groupId);
        if (!group) return acc;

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
        {
          category: PlayerCategory;
          type: TournamentType;
          groups: Record<string, { group: Group; matches: Match[] }>;
        }
      >,
    );
  }, [matches, groups]);

  // Define a type for the elements of `groupedFixtures` values
  type CategoryTypeGrouping = {
    category: PlayerCategory;
    type: TournamentType;
    groups: Record<string, { group: Group; matches: Match[] }>;
  };

  type CategoryTypeDataWithArrayGroups = {
    category: PlayerCategory;
    type: TournamentType;
    groups: { group: Group; matches: Match[] }[];
  };

  const filteredGroupedFixtures = useMemo(() => {
    return Object.values(groupedFixtures)
      .filter(
        // Explicitly type categoryTypeData to resolve 'unknown' type errors
        (categoryTypeData: CategoryTypeGrouping) =>
          (matchCategoryFilter === '' || categoryTypeData.category === matchCategoryFilter) &&
          (matchTypeFilter === '' || categoryTypeData.type === matchTypeFilter),
      )
      .map((categoryTypeData: CategoryTypeGrouping) => {
        const filteredGroupsArray = Object.values(categoryTypeData.groups).filter(
          // Explicitly type groupData to resolve 'unknown' type errors
          (groupData: { group: Group; matches: Match[] }) => matchGroupFilter === '' || groupData.group.name === matchGroupFilter,
        );
        return {
          ...categoryTypeData,
          groups: filteredGroupsArray,
        } as CategoryTypeDataWithArrayGroups;
      })
      .filter(categoryTypeData => categoryTypeData.groups.length > 0);
  }, [groupedFixtures, matchCategoryFilter, matchTypeFilter, matchGroupFilter]);


  const getMatchRowClasses = (status: MatchStatus) => {
    switch (status) {
      case MatchStatus.COMPLETED:
        return 'border-green-600 bg-gray-700';
      case MatchStatus.WALKOVER_P1:
      case MatchStatus.WALKOVER_P2:
        return 'border-yellow-600 bg-gray-700';
      case MatchStatus.DISQUALIFIED:
        return 'border-red-600 bg-gray-700';
      default:
        return 'border-gray-600 bg-gray-700';
    }
  };

  const getStatusTagClasses = (status: MatchStatus) => {
    switch (status) {
      case MatchStatus.COMPLETED:
        return 'bg-green-600 text-white';
      case MatchStatus.WALKOVER_P1:
      case MatchStatus.WALKOVER_P2:
        return 'bg-yellow-600 text-gray-900';
      case MatchStatus.DISQUALIFIED:
        return 'bg-red-600 text-white';
      case MatchStatus.IN_PROGRESS:
        return 'bg-blue-600 text-white';
      case MatchStatus.SCHEDULED:
      default:
        return 'bg-gray-500 text-white';
    }
  };


  return (
    <div className="container mx-auto p-4 md:p-8">
      <h1 className="text-4xl font-extrabold text-purple-400 mb-4 text-center">
        {settings.name}
      </h1>
      <p className="text-xl text-gray-300 mb-8 text-center">Tournament Details for Players</p>

      {/* General Info */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
        <h2 className="text-2xl font-bold text-purple-400 mb-4">Tournament Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-200">
          <div>
            <span className="font-semibold text-gray-300">Tournament Types:</span>{' '}
            {settings.types.join(', ')}
          </div>
          <div>
            <span className="font-semibold text-gray-300">Player Categories:</span>{' '}
            {settings.categories.join(', ')}
          </div>
        </div>
      </div>

      {/* Registered Players Section */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
        <h2 className="text-2xl font-bold text-purple-400 mb-4">Registered Players ({players.length})</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label htmlFor="playerSearch" className="block text-gray-300 text-sm font-bold mb-2">
              Search Player:
            </label>
            <input
              type="text"
              id="playerSearch"
              className="w-full p-2 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              placeholder="Search by name or mobile..."
              value={playerSearchTerm}
              onChange={(e) => setPlayerSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="playerCategoryFilter" className="block text-gray-300 text-sm font-bold mb-2">
              Filter by Category:
            </label>
            <select
              id="playerCategoryFilter"
              className="w-full p-2 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={playerCategoryFilter}
              onChange={(e) => setPlayerCategoryFilter(e.target.value as PlayerCategory | '')}
            >
              <option value="">All Categories</option>
              {settings.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredGroupedPlayers.length === 0 ? (
          <p className="text-gray-400">No players found matching your criteria.</p>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-600">
                {filteredGroupedPlayers.map(([mobile, playerList]: [string, Player[]]) => (
                  <tr key={mobile} className="hover:bg-gray-600 transition-colors duration-200">
                    <td className="px-4 py-3 whitespace-nowrap text-gray-200 font-semibold">
                      {mobile}
                    </td>
                    <td className="px-4 py-3">
                      {playerList.map((player) => (
                        <div key={player.id} className="flex items-center space-x-2 mb-1 last:mb-0">
                          <span className="text-gray-100">{player.name}</span>
                          <span className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded-full">
                            {player.categories.join(', ')}
                          </span>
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

      {/* Match Fixtures Section */}
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-purple-600 mb-8">
        <h2 className="text-2xl font-bold text-purple-400 mb-4">Match Fixtures & Results</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label htmlFor="matchCategoryFilter" className="block text-gray-300 text-sm font-bold mb-2">
              Filter by Category:
            </label>
            <select
              id="matchCategoryFilter"
              className="w-full p-2 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={matchCategoryFilter}
              onChange={(e) => {
                setMatchCategoryFilter(e.target.value as PlayerCategory | '');
                setMatchGroupFilter(''); // Reset group filter on category change
              }}
            >
              <option value="">All Categories</option>
              {settings.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="matchTypeFilter" className="block text-gray-300 text-sm font-bold mb-2">
              Filter by Type:
            </label>
            <select
              id="matchTypeFilter"
              className="w-full p-2 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={matchTypeFilter}
              onChange={(e) => {
                setMatchTypeFilter(e.target.value as TournamentType | '');
                setMatchGroupFilter(''); // Reset group filter on type change
              }}
            >
              <option value="">All Types</option>
              {settings.types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="matchGroupFilter" className="block text-gray-300 text-sm font-bold mb-2">
              Filter by Group:
            </label>
            <select
              id="matchGroupFilter"
              className="w-full p-2 rounded-md bg-gray-700 text-gray-100 border border-gray-600 focus:ring-2 focus:ring-purple-500 transition-colors duration-200"
              value={matchGroupFilter}
              onChange={(e) => setMatchGroupFilter(e.target.value)}
              disabled={!matchCategoryFilter && !matchTypeFilter}
            >
              <option value="">All Groups</option>
              {Object.values(groupedFixtures)
                .filter(
                  (ctd: CategoryTypeGrouping) => // Explicitly type
                    (matchCategoryFilter === '' || ctd.category === matchCategoryFilter) &&
                    (matchTypeFilter === '' || ctd.type === matchTypeFilter),
                )
                .flatMap((ctd) => Object.values(ctd.groups))
                .map((gd) => gd.group.name)
                .filter((value, index, self) => self.indexOf(value) === index) // Unique group names
                .sort()
                .map((groupName) => (
                  <option key={groupName} value={groupName}>
                    {groupName}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {filteredGroupedFixtures.length === 0 ? (
          <p className="text-gray-400">No matches found matching your criteria.</p>
        ) : (
          <div className="space-y-8">
            {filteredGroupedFixtures.map(
              (categoryTypeData: CategoryTypeDataWithArrayGroups) => (
                <div
                  key={`${categoryTypeData.category}|${categoryTypeData.type}`}
                  className="border border-gray-600 rounded-lg p-4 bg-gray-700"
                >
                  <h4 className="text-lg font-bold text-purple-300 mb-4">
                    {categoryTypeData.category} - {categoryTypeData.type}
                  </h4>
                  <div className="space-y-6">
                    {categoryTypeData.groups.map(
                      (groupData: { group: Group; matches: Match[] }) => (
                        <div key={groupData.group.id} className="border border-gray-500 rounded-md p-3 bg-gray-600">
                          <h5 className="text-md font-semibold text-gray-100 mb-3">
                            {groupData.group.name}
                          </h5>
                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-500">
                              <thead className="bg-gray-500">
                                <tr>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Match
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Player 1
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Player 2
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Score
                                  </th>
                                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                                    Status
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-600">
                                {groupData.matches.map((match) => {
                                  const p1 = playersMap.get(match.player1Id);
                                  const p2 = playersMap.get(match.player2Id);
                                  return (
                                    <tr key={match.id} className={`${getMatchRowClasses(match.status)} border-l-4`}>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p1?.name || 'Unknown'} vs {p2?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p1?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {p2?.name || 'Unknown'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap text-gray-100">
                                        {match.status === MatchStatus.COMPLETED ||
                                        match.status === MatchStatus.WALKOVER_P1 ||
                                        match.status === MatchStatus.WALKOVER_P2 ||
                                        match.status === MatchStatus.DISQUALIFIED
                                          ? `${match.player1Score ?? '0'} - ${match.player2Score ?? '0'}`
                                          : 'N/A'}
                                      </td>
                                      <td className="px-3 py-2 whitespace-nowrap">
                                        <span
                                          className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusTagClasses(
                                            match.status,
                                          )} flex items-center justify-center min-w-[100px]`}
                                        >
                                          {match.status === MatchStatus.COMPLETED && (
                                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                          )}
                                          {match.status}
                                        </span>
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
    </div>
  );
};

export default PlayerView;