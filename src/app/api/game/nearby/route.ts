import { NextResponse } from 'next/server';
import { gameStore } from '@/lib/server/store';
import { Coordinates } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { latitude, longitude } = body;

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: 'Missing location data' },
        { status: 400 }
      );
    }

    const location: Coordinates = { latitude, longitude };
    // Search within 100 meters (0.1km) by default, or maybe more? Let's say 50 meters for same room.
    // Making it slightly strict to avoid random people joining.
    const games = gameStore.findNearbyGames(location, 0.05); 

    return NextResponse.json({ games });
  } catch (error) {
    console.error('Error searching games:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
