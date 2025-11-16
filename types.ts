// Enums
export enum TournamentType {
  MEN_SINGLES = 'Men Singles',
  MEN_DOUBLES = 'Men Doubles',
  WOMEN_SINGLES = 'Women Singles',
  WOMEN_DOUBLES = 'Women Doubles',
  MIXED_DOUBLES = 'Mixed Doubles',
}

export enum PlayerCategory {
  OPEN = 'Open',
  PLUS_30 = '30+',
  PLUS_40 = '40+',
  PLUS_50 = '50+',
  PLUS_60 = '60+',
  PLUS_70 = '70+',
}

export enum MatchStatus {
  SCHEDULED = 'Scheduled',
  IN_PROGRESS = 'In-Progress',
  COMPLETED = 'Completed',
  WALKOVER_P1 = 'Walkover P1',
  WALKOVER_P2 = 'Walkover P2',
  DISQUALIFIED = 'Disqualified',
}

// Interfaces
export interface Player {
  id: string;
  name: string;
  mobile: string; // Unique identifier for a player entity
  categories: PlayerCategory[]; // A player can be in multiple categories
  feePaid: boolean;
}

export interface MatchHistoryEntry {
  timestamp: string;
  changedBy: 'Admin'; // Could be extended to 'Player' etc.
  oldState: {
    player1Score?: number | null;
    player2Score?: number | null;
    status: MatchStatus;
  };
  newState: {
    player1Score?: number | null;
    player2Score?: number | null;
    status: MatchStatus;
  };
  reason?: string;
}

export interface Match {
  id: string;
  category: PlayerCategory;
  type: TournamentType;
  groupId: string;
  player1Id: string;
  player2Id: string;
  player1Score: number | null;
  player2Score: number | null;
  status: MatchStatus;
  history: MatchHistoryEntry[];
}

export interface Group {
  id: string;
  name: string; // e.g., "Group A"
  category: PlayerCategory;
  type: TournamentType;
  playerIds: string[]; // IDs of players in this group
}

export interface TournamentSettings {
  name: string;
  types: TournamentType[];
  categories: PlayerCategory[];
}

export interface TournamentData {
  settings: TournamentSettings | null;
  players: Player[];
  groups: Group[];
  matches: Match[];
  isPublished: boolean;
}

export interface CategoryFixture {
  category: PlayerCategory;
  type: TournamentType;
  groupName: string;
  player1Name: string;
  player2Name: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// Custom Blob interface for Live API audio streaming
export interface Blob {
  data: string;
  mimeType: string;
}