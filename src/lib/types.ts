export type Player = {
  id: string;
  name: string;
  balance: number;
  isHost: boolean;
  avatar?: string;
};

export type Transaction = {
  id: string;
  fromId: string; // 'BANK' or player ID
  toId: string;   // 'BANK' or player ID
  amount: number;
  timestamp: number;
  description?: string;
};

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type GameState = {
  code: string;
  hostId: string;
  location?: Coordinates; // Host's location
  players: Player[];
  transactions: Transaction[];
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  settings: {
    startingBalance: number;
  };
};

export const INITIAL_BALANCE = 1500;
