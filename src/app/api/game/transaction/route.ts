import { NextResponse } from 'next/server';
import { gameStore } from '@/lib/server/store';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, fromId, toId, amount } = body;

    if (!code || !fromId || !toId || !amount) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const game = gameStore.getGame(code);
    if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });

    // Validate players
    const fromPlayer = fromId === 'BANK' ? { name: 'Bank', balance: Infinity } : game.players.find(p => p.id === fromId);
    const toPlayer = toId === 'BANK' ? { name: 'Bank', balance: Infinity } : game.players.find(p => p.id === toId);

    if (!fromPlayer || !toPlayer) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 });
    }

    if (fromId !== 'BANK' && fromPlayer.balance < amount) {
       return NextResponse.json({ error: 'Insufficient funds' }, { status: 400 });
    }

    // Perform transaction using store helper to trigger updates
    gameStore.updateGame(code, (g) => {
        const from = fromId === 'BANK' ? { balance: Infinity } : g.players.find(p => p.id === fromId);
        const to = toId === 'BANK' ? { balance: Infinity } : g.players.find(p => p.id === toId);
        
        if (from && fromId !== 'BANK') from.balance -= amount;
        if (to && toId !== 'BANK') to.balance += amount;
        
        // Record transaction
        const transaction = {
            id: crypto.randomUUID(),
            fromId,
            toId,
            amount,
            timestamp: Date.now(),
            description: `Transfer from ${fromPlayer.name} to ${toPlayer.name}`
        };
        g.transactions.unshift(transaction);
    });
    
    // Fetch updated game to return
    const updatedGame = gameStore.getGame(code);

    return NextResponse.json({ success: true, game: updatedGame });
  } catch (error) {
    console.error('Transaction error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
