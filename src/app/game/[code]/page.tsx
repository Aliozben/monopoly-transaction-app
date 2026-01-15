'use client';

import { useEffect, useState, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Wallet, ArrowRightLeft, History, Users as UsersIcon } from 'lucide-react';
import { GameState, Player, Transaction } from '@/lib/types';
import { cn } from '@/lib/utils';
import { BankerDashboard } from './BankerDashboard';

export default function GameLobby({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const searchParams = useSearchParams();
  const playerId = searchParams?.get('playerId');
  const router = useRouter();

  const [game, setGame] = useState<GameState | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Transaction State
  const [showPayModal, setShowPayModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [payType, setPayType] = useState<'PLAYER' | 'BANK'>('PLAYER'); // Not really needed if we merge the UI but good for tracking context

  const handleTransaction = async () => {
    if (!amount || !selectedRecipient || !currentPlayer) return;
    setProcessing(true);
    try {
      const res = await fetch('/api/game/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          fromId: currentPlayer.id,
          toId: selectedRecipient,
          amount: parseInt(amount),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Transaction failed');
        return;
      }

      // Success
      setShowPayModal(false);
      setAmount('');
      setSelectedRecipient('');
      
      // Ideally updates immediately via poll, but let's manual fetch or wait for poll
    } catch (error) {
       console.error(error);
       alert("Failed to process transaction");
    } finally {
      setProcessing(false);
    }
  };
  
  const openPayModal = (type: 'PLAYER' | 'BANK') => {
    setPayType(type);
    setSelectedRecipient(type === 'BANK' ? 'BANK' : '');
    setShowPayModal(true);
  };


  // SSE for real-time updates
  useEffect(() => {
    if (!playerId || !code) return;

    // Initial fetch
    fetch(`/api/game/${code}/state`)
      .then(res => res.json())
      .then(data => {
         if(data && !data.error) {
           setGame(data);
           const me = data.players.find((p: Player) => p.id === playerId);
           if (me) setCurrentPlayer(me);
           setLoading(false);
         }
      })
      .catch(console.error);

    // Subscribe to stream
    const eventSource = new EventSource(`/api/game/${code}/stream`);
    
    eventSource.onmessage = (event) => {
       const data = JSON.parse(event.data);
       setGame(data);
       const me = data.players.find((p: Player) => p.id === playerId);
       if (me) setCurrentPlayer(me);
    };

    eventSource.onerror = (error) => {
       console.error("SSE Error:", error);
       eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [code, playerId]);

  if (!playerId) {
    return <div className="p-8 text-center">Invalid session. Please join again.</div>;
  }

  if (loading && !game) {
     return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!game) {
     return <div className="p-8 text-center">Game not found.</div>;
  }

  return (
    <main className="min-h-screen bg-background p-4 pb-20">
      {/* Header / Balance */}
      <div className="mb-6 space-y-2">
        <div className="flex items-center justify-between">
           <span className="text-sm font-medium text-muted-foreground">Game Code: {game.code}</span>
           <span className="text-sm font-medium text-primary">{currentPlayer?.name}</span>
        </div>
        <Card className="bg-primary text-primary-foreground border-none">
          <CardContent className="p-6 flex flex-col items-center justify-center">
            <span className="text-sm opacity-80 mb-1">Current Balance</span>
            <h1 className="text-5xl font-black tracking-tight">
              ${currentPlayer?.balance.toLocaleString()}
            </h1>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Button className="h-24 flex-col gap-2 text-lg" variant="default" onClick={() => openPayModal('PLAYER')}>
          <ArrowRightLeft className="w-8 h-8" />
          Pay Player
        </Button>
        <Button className="h-24 flex-col gap-2 text-lg" variant="secondary" onClick={() => openPayModal('BANK')}>
          <Wallet className="w-8 h-8" />
          Pay Bank
        </Button>
      </div>

      {/* Players List (For verification/Host view) */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <UsersIcon className="w-5 h-5" /> Players ({game.players.length})
        </h3>
        <div className="space-y-2">
          {game.players.map(player => (
            <div key={player.id} className="flex items-center justify-between p-3 bg-card/50 rounded-xl border border-border/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center text-white font-bold">
                  {player.name[0]}
                </div>
                <div>
                  <p className="font-medium">{player.name}</p>
                  {player.isHost && <span className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">Banker</span>}
                </div>
              </div>
              <span className="font-mono font-semibold">${player.balance.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction History */}
      <div className="space-y-4 mb-24">
        <h3 className="text-lg font-semibold flex items-center gap-2">
           <History className="w-5 h-5" /> Recent Transactions
        </h3>
        {game.transactions.length === 0 ? (
           <div className="text-center p-8 bg-card/30 rounded-xl border border-border/30 text-muted-foreground">
              No transactions yet.
           </div>
        ) : (
          <div className="space-y-3">
            {game.transactions.map(tx => (
               <div key={tx.id} className="p-4 bg-card rounded-xl border border-border/50 flex items-center justify-between">
                  <div className="flex flex-col">
                     <span className="font-medium text-sm">{tx.description}</span>
                     <span className="text-xs text-muted-foreground">{new Date(tx.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <span className={cn(
                    "font-bold font-mono",
                    tx.toId === currentPlayer?.id ? "text-green-500" : 
                    tx.fromId === currentPlayer?.id ? "text-red-500" : "text-foreground"
                  )}>
                    {tx.toId === currentPlayer?.id ? '+' : tx.fromId === currentPlayer?.id ? '-' : ''}
                    ${tx.amount.toLocaleString()}
                  </span>
               </div>
            ))}
          </div>
        )}
      </div>

      {/* Banker View */}
      {currentPlayer?.isHost && game && (
          <BankerDashboard game={game} refreshGame={() => { /* It auto refreshes via poll, but we can allow manual trigger if we expose fetchGame var */ }} />
      )}

      {/* Pay Modal/Overlay */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          <Card className="w-full sm:max-w-md h-[80vh] sm:h-auto animate-accordion-up sm:animate-none flex flex-col">
            <CardHeader>
              <CardTitle>Make a Payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 flex-1 overflow-y-auto">
               <div className="space-y-2">
                 <label className="text-sm font-medium">Amount</label>
                 <div className="relative">
                   <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                   <Input 
                      type="number" 
                      className="pl-7 text-lg font-bold" 
                      placeholder="0" 
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                   />
                 </div>
               </div>

               <div className="space-y-2">
                 <label className="text-sm font-medium">To:</label>
                 <div className="grid grid-cols-2 gap-2">
                    {/* Bank Option */}
                    <div 
                      className={cn(
                        "p-4 rounded-xl border border-border cursor-pointer transition-all",
                        selectedRecipient === 'BANK' ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                      )}
                      onClick={() => setSelectedRecipient('BANK')}
                    >
                      <div className="font-bold">The Bank</div>
                    </div>
                    {/* Players Option */}
                     {game.players.filter(p => p.id !== currentPlayer?.id).map(p => (
                       <div 
                        key={p.id}
                        className={cn(
                          "p-4 rounded-xl border border-border cursor-pointer transition-all",
                          selectedRecipient === p.id ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                        )}
                        onClick={() => setSelectedRecipient(p.id)}
                       >
                         <div className="font-bold truncate">{p.name}</div>
                       </div>
                     ))}
                 </div>
               </div>
            </CardContent>
            <div className="p-6 pt-0 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowPayModal(false)}>Cancel</Button>
              <Button 
                className="flex-1" 
                onClick={handleTransaction} 
                disabled={!amount || !selectedRecipient || processing}
              >
                {processing ? 'Paying...' : 'Pay'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
