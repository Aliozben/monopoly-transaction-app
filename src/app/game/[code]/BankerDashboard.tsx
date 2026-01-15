'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GameState, Player, INITIAL_BALANCE } from '@/lib/types';
import { Settings, RefreshCw, PlusCircle, MinusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankerDashboardProps {
  game: GameState;
  refreshGame: () => void;
}

export function BankerDashboard({ game, refreshGame }: BankerDashboardProps) {
  const [editingPlayer, setEditingPlayer] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleAdjustFunds = async (playerId: string, type: 'ADD' | 'SUBTRACT') => {
    if (!adjustAmount) return;
    setProcessing(true);
    try {
        // We reuse the transaction API but with 'BANK' as source/destination
        const amount = parseInt(adjustAmount);
        const fromId = type === 'ADD' ? 'BANK' : playerId;
        const toId = type === 'ADD' ? playerId : 'BANK';

        const res = await fetch('/api/game/transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: game.code,
              fromId,
              toId,
              amount,
            }),
          });
          
          if (res.ok) {
             setEditingPlayer(null);
             setAdjustAmount('');
             refreshGame();
          }
    } catch (error) {
        console.error(error);
        alert('Failed to adjust funds');
    } finally {
        setProcessing(false);
    }
  };

  return (
    <div className="mt-8 space-y-4 animate-accordion-down">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
                <Settings className="w-5 h-5" /> Banker Controls
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={refreshGame}>
                <RefreshCw className="w-4 h-4" />
            </Button>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="space-y-4">
                {game.players.map(player => (
                    <div key={player.id} className="p-3 bg-background rounded-xl border border-border flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold">{player.name}</span>
                            <span className="font-mono text-muted-foreground">${player.balance.toLocaleString()}</span>
                        </div>
                        
                        {editingPlayer === player.id ? (
                            <div className="flex items-center gap-2">
                                <Input 
                                    type="number" 
                                    placeholder="Amount" 
                                    value={adjustAmount} 
                                    onChange={e => setAdjustAmount(e.target.value)}
                                    className="h-9"
                                />
                                <Button size="sm" variant="outline" onClick={() => {
                                    handleAdjustFunds(player.id, 'ADD');
                                }} disabled={processing}>
                                    <PlusCircle className="w-4 h-4 text-green-500" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => {
                                    handleAdjustFunds(player.id, 'SUBTRACT');
                                }} disabled={processing}>
                                    <MinusCircle className="w-4 h-4 text-red-500" />
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => setEditingPlayer(null)}>
                                    Cancel
                                </Button>
                            </div>
                        ) : (
                            <Button size="sm" variant="secondary" className="w-full h-8" onClick={() => setEditingPlayer(player.id)}>
                                Adjust Funds
                            </Button>
                        )}
                    </div>
                ))}
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
