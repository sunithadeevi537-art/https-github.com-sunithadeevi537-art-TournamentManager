import {
  Player,
  Match,
  Group,
  TournamentType,
  PlayerCategory,
  MatchStatus,
  TournamentData,
  CategoryFixture,
  MatchHistoryEntry,
  Blob, // Import Blob from local types
} from './types';
// Removed incorrect import: import { Blob } from '@google/genai'; // This was causing the error

// --- Local Storage Utilities ---
const STORAGE_KEY = 'tournamentManagerData';
const ADMIN_LOGIN_KEY = 'tournamentManagerAdminLoggedIn';

export const loadDataFromLocalStorage = (): TournamentData | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Failed to load data from localStorage:', error);
    return null;
  }
};

export const saveDataToLocalStorage = (data: TournamentData) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save data to localStorage:', error);
  }
};

export const setAdminLoggedIn = (isLoggedIn: boolean) => {
  localStorage.setItem(ADMIN_LOGIN_KEY, JSON.stringify(isLoggedIn));
};

export const isAdminLoggedIn = (): boolean => {
  try {
    const status = localStorage.getItem(ADMIN_LOGIN_KEY);
    return status ? JSON.parse(status) : false;
  } catch (error) {
    console.error('Failed to get admin login status from localStorage:', error);
    return false;
  }
};

// --- UUID Generation ---
export const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// --- CSV Parsing ---
interface CsvPlayerRow {
  name: string;
  mobileNumber: string;
  categories: string; // e.g., "Open,40+"
  paid: string; // "Y" or "N"
}

export const mapCategoryString = (categoryStr: string): PlayerCategory | undefined => {
  const normalizedStr = categoryStr.trim().toLowerCase().replace('+', '');
  switch (normalizedStr) {
    case 'open':
      return PlayerCategory.OPEN;
    case '30':
      return PlayerCategory.PLUS_30;
    case '40':
      return PlayerCategory.PLUS_40;
    case '50':
      return PlayerCategory.PLUS_50;
    case '60':
      return PlayerCategory.PLUS_60;
    case '70':
      return PlayerCategory.PLUS_70;
    default:
      return undefined;
  }
};

export const parseCSV = (csvContent: string): { players: Player[]; warnings: string[] } => {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 2) {
    throw new Error('CSV file is empty or contains only headers.');
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const expectedHeaders = ['Name', 'MobileNumber', 'Categories', 'Paid(Y/N)'];

  if (!expectedHeaders.every((h) => headers.includes(h))) {
    throw new Error(
      `CSV headers must include: ${expectedHeaders.join(', ')}. Found: ${headers.join(', ')}`,
    );
  }

  const players: Player[] = [];
  const warnings: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    if (values.length !== headers.length) {
      warnings.push(`Skipping malformed row ${i + 1}: "${lines[i]}"`);
      continue;
    }

    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index];
    });

    const playerName = row['Name'];
    const mobileNumber = row['MobileNumber'];
    const categoryStrings = row['Categories'].split(';').map((c) => c.trim()); // Allow semicolon separated
    const feePaid = row['Paid(Y/N)']?.toUpperCase() === 'Y';

    if (!playerName || !mobileNumber || !categoryStrings.length) {
      warnings.push(`Skipping row ${i + 1} due to missing Name, MobileNumber, or Categories.`);
      continue;
    }

    const playerCategories: PlayerCategory[] = [];
    for (const catStr of categoryStrings) {
      const mappedCat = mapCategoryString(catStr);
      if (mappedCat) {
        playerCategories.push(mappedCat);
      } else {
        warnings.push(`Row ${i + 1}: Invalid category "${catStr}" for player "${playerName}".`);
      }
    }

    if (playerCategories.length === 0) {
      warnings.push(`Skipping row ${i + 1}: No valid categories found for player "${playerName}".`);
      continue;
    }
    if (playerCategories.length > 2) {
      warnings.push(`Row ${i + 1}: Player "${playerName}" has more than 2 categories. Only the first two will be considered.`);
      playerCategories.splice(2);
    }

    players.push({
      id: generateUUID(),
      name: playerName,
      mobile: mobileNumber,
      categories: playerCategories,
      feePaid: feePaid,
    });
  }

  return { players, warnings };
};

// --- CSV Export ---
export const exportToCSV = (filename: string, data: string[][]) => {
  const csvContent = data.map((e) => e.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }); // Using native Blob here
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

// --- Fixture Generation ---
const generateRoundRobinMatches = (
  playerIds: string[],
  category: PlayerCategory,
  type: TournamentType,
  groupId: string,
): Match[] => {
  const matches: Match[] = [];
  const numPlayers = playerIds.length;

  for (let i = 0; i < numPlayers; i++) {
    for (let j = i + 1; j < numPlayers; j++) {
      matches.push({
        id: generateUUID(),
        category,
        type,
        groupId,
        player1Id: playerIds[i],
        player2Id: playerIds[j],
        player1Score: null,
        player2Score: null,
        status: MatchStatus.SCHEDULED,
        history: [],
      });
    }
  }
  return matches;
};

export const generateFixtures = (
  allPlayers: Player[],
  selectedCategory: PlayerCategory,
  selectedType: TournamentType,
): { groups: Group[]; matches: Match[]; warnings: string[] } => {
  const warnings: string[] = [];
  const playersInvolved = allPlayers.filter(
    (p) => p.categories.includes(selectedCategory),
  );

  if (playersInvolved.length < 4) {
    throw new Error(
      `Minimum 4 players required for ${selectedCategory} ${selectedType}. Found ${playersInvolved.length}.`,
    );
  }

  // Shuffle players for random grouping
  const shuffledPlayers = [...playersInvolved].sort(() => Math.random() - 0.5);

  const newGroups: Group[] = [];
  const newMatches: Match[] = [];

  const minPlayersPerGroup = 4;
  const maxPlayersPerGroup = 6;
  let currentPlayerIndex = 0;
  let groupCounter = 1;

  while (currentPlayerIndex < shuffledPlayers.length) {
    const remainingPlayers = shuffledPlayers.length - currentPlayerIndex;

    let groupPlayerIds: string[] = [];
    if (remainingPlayers >= minPlayersPerGroup * 2) {
      // If enough players for at least two more full groups, try to fill up to max
      groupPlayerIds = shuffledPlayers
        .slice(currentPlayerIndex, currentPlayerIndex + maxPlayersPerGroup)
        .map((p) => p.id);
      currentPlayerIndex += maxPlayersPerGroup;
    } else if (remainingPlayers >= minPlayersPerGroup) {
      // If enough for one group
      groupPlayerIds = shuffledPlayers
        .slice(currentPlayerIndex, currentPlayerIndex + remainingPlayers)
        .map((p) => p.id);
      currentPlayerIndex += remainingPlayers;
    } else {
      // Handle edge cases where remaining players are too few for a new group
      // This logic tries to re-distribute if the last group is too small (e.g., 1, 2, 3 players)
      if (newGroups.length > 0 && remainingPlayers < minPlayersPerGroup) {
        warnings.push(
          `Only ${remainingPlayers} players remaining for a group. Attempting to redistribute.`,
        );
        // Try to add remaining players to existing groups
        for (const player of shuffledPlayers.slice(currentPlayerIndex)) {
          let added = false;
          // Try to add to the smallest group first, or any group that won't exceed max
          const sortedGroups = [...newGroups].sort((a, b) => a.playerIds.length - b.playerIds.length);
          for (const group of sortedGroups) {
            if (group.playerIds.length < maxPlayersPerGroup) {
              group.playerIds.push(player.id);
              added = true;
              break;
            }
          }
          if (!added) {
            warnings.push(
              `Could not redistribute player ${player.name} (${player.id}) as all existing groups are full. This player will not be in a fixture.`,
            );
          }
        }
        currentPlayerIndex = shuffledPlayers.length; // All players handled (or warned about)
        break; // Exit loop after redistribution attempt
      } else {
        throw new Error(`Could not form groups: only ${remainingPlayers} players left for a new group (need ${minPlayersPerGroup}-${maxPlayersPerGroup}).`);
      }
    }

    if (groupPlayerIds.length > 0) {
      const groupId = generateUUID();
      newGroups.push({
        id: groupId,
        name: `Group ${String.fromCharCode(64 + groupCounter)}`, // A, B, C...
        category: selectedCategory,
        type: selectedType,
        playerIds: groupPlayerIds,
      });
      newMatches.push(
        ...generateRoundRobinMatches(groupPlayerIds, selectedCategory, selectedType, groupId),
      );
      groupCounter++;
    }
  }

  // Final check for empty groups or groups outside min/max after distribution
  newGroups.forEach(group => {
    if (group.playerIds.length < minPlayersPerGroup || group.playerIds.length > maxPlayersPerGroup) {
      warnings.push(`Warning: Group "${group.name}" for ${group.category} ${group.type} has ${group.playerIds.length} players, which is outside the recommended range of ${minPlayersPerGroup}-${maxPlayersPerGroup}.`);
    }
  });


  return { groups: newGroups, matches: newMatches, warnings };
};

export const parseCustomFixtures = (
  jsonContent: string,
  allPlayers: Player[],
): { groups: Group[]; matches: Match[]; warnings: string[] } => {
  const warnings: string[] = [];
  const parsedFixtures: CategoryFixture[] = JSON.parse(jsonContent);

  const newGroups: Group[] = [];
  const newMatches: Match[] = [];
  const tempGroupPlayers: {
    [key: string]: { [groupName: string]: Set<string> };
  } = {}; // {`${category}|${type}`: {groupName: Set<playerId>}}

  let groupCounter: { [key: string]: number } = {}; // To assign unique group IDs for same category/type

  for (const fixture of parsedFixtures) {
    const { category, type, groupName, player1Name, player2Name } = fixture;

    const player1 = allPlayers.find((p) => p.name === player1Name && p.categories.includes(category));
    const player2 = allPlayers.find((p) => p.name === player2Name && p.categories.includes(category));

    if (!player1) {
      warnings.push(`Player "${player1Name}" not found or not in category "${category}". Skipping match.`);
      continue;
    }
    if (!player2) {
      warnings.push(`Player "${player2Name}" not found or not in category "${category}". Skipping match.`);
      continue;
    }

    const groupKey = `${category}|${type}|${groupName}`;
    if (!tempGroupPlayers[groupKey]) {
      tempGroupPlayers[groupKey] = {};
    }
    if (!tempGroupPlayers[groupKey][groupName]) {
      tempGroupPlayers[groupKey][groupName] = new Set<string>();
    }

    tempGroupPlayers[groupKey][groupName].add(player1.id);
    tempGroupPlayers[groupKey][groupName].add(player2.id);

    newMatches.push({
      id: generateUUID(),
      category,
      type,
      groupId: '', // Will be updated after groups are finalized
      player1Id: player1.id,
      player2Id: player2.id,
      player1Score: null,
      player2Score: null,
      status: MatchStatus.SCHEDULED,
      history: [],
    });
  }

  // Create groups and assign groupIds to matches
  for (const groupKey in tempGroupPlayers) {
    const [categoryStr, typeStr, rawGroupName] = groupKey.split('|');
    const category = categoryStr as PlayerCategory;
    const type = typeStr as TournamentType;

    const groupPlayerIds = Array.from(tempGroupPlayers[groupKey][rawGroupName]);
    const groupId = generateUUID();

    if (!groupCounter[groupKey]) {
      groupCounter[groupKey] = 0;
    }
    groupCounter[groupKey]++;
    const nameSuffix = rawGroupName || `Group ${String.fromCharCode(64 + groupCounter[groupKey])}`;

    newGroups.push({
      id: groupId,
      name: nameSuffix,
      category,
      type,
      playerIds: groupPlayerIds,
    });

    // Update matches with the correct groupId
    newMatches.forEach((match) => {
      const matchGroupKey = `${match.category}|${match.type}|${
        parsedFixtures.find(
          (f) =>
            f.category === match.category &&
            f.type === match.type &&
            ((allPlayers.find((p) => p.id === match.player1Id)?.name === f.player1Name &&
              allPlayers.find((p) => p.id === match.player2Id)?.name === f.player2Name) ||
              (allPlayers.find((p) => p.id === match.player1Id)?.name === f.player2Name &&
                allPlayers.find((p) => p.id === match.player2Id)?.name === f.player1Name))
        )?.groupName
      }`;
      if (matchGroupKey === groupKey) {
        match.groupId = groupId;
      }
    });
  }

  return { groups: newGroups, matches: newMatches, warnings };
};

export const getMatchHistoryEntry = (
  match: Match,
  player1Score: number | null,
  player2Score: number | null,
  status: MatchStatus,
  reason?: string,
): MatchHistoryEntry => {
  return {
    timestamp: new Date().toISOString(),
    changedBy: 'Admin',
    oldState: {
      player1Score: match.player1Score,
      player2Score: match.player2Score,
      status: match.status,
    },
    newState: {
      player1Score: player1Score,
      player2Score: player2Score,
      status: status,
    },
    reason: reason,
  };
};

export const createBlob = (data: Float32Array): Blob => {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
};

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}