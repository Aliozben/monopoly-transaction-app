import { GameState, Player, Transaction, INITIAL_BALANCE, Coordinates } from "@/lib/types";

// In-memory storage
const games = new Map<string, GameState>();
const listeners = new Map<string, Set<(state: GameState) => void>>();

export const gameStore = {
  createGame: (hostId: string, hostName: string, hostAvatar?: string, location?: Coordinates): GameState => {
    const code = Math.random().toString().slice(2, 6); // Simple 4-digit code
    const host: Player = {
      id: hostId,
      name: hostName,
      balance: INITIAL_BALANCE,
      isHost: true,
      avatar: hostAvatar,
    };

    const newGame: GameState = {
      code,
      hostId,
      location,
      players: [host],
      transactions: [],
      status: 'WAITING',
      settings: {
        startingBalance: INITIAL_BALANCE,
      },
    };

    games.set(code, newGame);
    return newGame;
  },

  getGame: (code: string): GameState | undefined => {
    return games.get(code);
  },

  joinGame: (code: string, playerId: string, playerName: string, avatar?: string): GameState | null => {
    const game = games.get(code);
    if (!game) return null;
    
    // validat if player already exists
    const existingPlayer = game.players.find(p => p.id === playerId);
    if (existingPlayer) return game;

    const newPlayer: Player = {
      id: playerId,
      name: playerName,
      balance: game.settings.startingBalance,
      isHost: false,
      avatar,
    };

    game.players.push(newPlayer);
    gameStore.notify(code);
    return game;
  },

  findNearbyGames: (userLocation: Coordinates, radiusKm: number = 0.1): GameState[] => {
    // 0.1km = 100 meters default radius
    const nearbyGames: GameState[] = [];
    const { calculateDistance } = require("@/lib/geo"); 

    for (const game of games.values()) {
      if (game.status === 'WAITING' && game.location) {
        const distance = calculateDistance(userLocation, game.location);
        if (distance <= radiusKm) {
          nearbyGames.push(game);
        }
      }
    }
    return nearbyGames;
  },

  subscribe: (code: string, listener: (state: GameState) => void) => {
    if (!listeners.has(code)) {
      listeners.set(code, new Set());
    }
    listeners.get(code)!.add(listener);
    
    // Return unsubscribe function
    return () => {
      const codeListeners = listeners.get(code);
      if (codeListeners) {
        codeListeners.delete(listener);
        if (codeListeners.size === 0) {
           listeners.delete(code);
        }
      }
    };
  },

  notify: (code: string) => {
    const game = games.get(code);
    const codeListeners = listeners.get(code);
    if (game && codeListeners) {
      codeListeners.forEach(listener => listener(game));
    }
  },
  
  updateGame: (code: string, updater: (game: GameState) => void) => {
      const game = games.get(code);
      if(game) {
          updater(game);
          gameStore.notify(code);
      }
  }
};
