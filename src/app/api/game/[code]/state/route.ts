import { NextResponse } from 'next/server';
import { gameStore } from '@/lib/server/store';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const code = (await params).code;
  const game = gameStore.getGame(code);

  if (!game) {
    return NextResponse.json({ error: 'Game not found' }, { status: 404 });
  }

  return NextResponse.json(game);
}
