import { NextResponse } from 'next/server';
import { gameStore } from '@/lib/server/store';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, playerId, playerName, avatar } = body;

    if (!code || !playerId || !playerName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const game = gameStore.joinGame(code, playerId, playerName, avatar);
    
    if (game) {
        gameStore.notify(code);
    }

    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(game);
  } catch (error) {
    console.error('Error joining game:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
