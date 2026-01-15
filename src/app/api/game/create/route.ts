import { NextResponse } from 'next/server';
import { gameStore } from '@/lib/server/store';
import { Coordinates } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { hostId, hostName, avatar, location } = body;

    if (!hostId || !hostName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const game = gameStore.createGame(hostId, hostName, avatar, location as Coordinates);

    return NextResponse.json(game);
  } catch (error) {
    console.error('Error creating game:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
