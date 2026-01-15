'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Users, ArrowRight, Wallet } from 'lucide-react';
import { getPosition } from '@/lib/geo';

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [nearbyGames, setNearbyGames] = useState<any[]>([]);
  const [showNearby, setShowNearby] = useState(false);

  const handleHostGame = async () => {
    setLoading(true);
    try {
      const location = await getPosition().catch(() => undefined);
      const res = await fetch('/api/game/create', {
        method: 'POST',
        body: JSON.stringify({
          hostId: crypto.randomUUID(), // Temp ID generation
          hostName: 'Banker', // Default host name
          location
        }),
      });
      const data = await res.json();
      if (data.code) {
        // Redirect to game lobby
        router.push(`/game/${data.code}?playerId=${data.hostId}`);
      }
    } catch (error) {
      console.error(error);
      alert('Failed to create game');
    } finally {
      setLoading(false);
    }
  };

  const handleFindNearby = async () => {
    setLoading(true);
    try {
      const position = await getPosition();
      const res = await fetch('/api/game/nearby', {
        method: 'POST',
        body: JSON.stringify(position),
      });
      const data = await res.json();
      setNearbyGames(data.games || []);
      setShowNearby(true);
    } catch (error) {
      console.error(error);
      alert('Could not get location or find games');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGame = async () => {
    if (joinCode.length < 4) return;
    setLoading(true);
    try {
      // For joining, we need a player ID. 
      // In a real app we'd ask for a name first. For now, prompt or auto-gen.
      const playerName = prompt("Enter your name:") || `Player ${Math.floor(Math.random() * 1000)}`;
      const playerId = crypto.randomUUID();

      const res = await fetch('/api/game/join', {
        method: 'POST',
        body: JSON.stringify({
          code: joinCode,
          playerId,
          playerName,
        }),
      });

      if (!res.ok) {
         const err = await res.json();
         alert(err.error || 'Failed to join');
         return;
      }

      const data = await res.json();
      router.push(`/game/${data.code}?playerId=${playerId}`);
    } catch (error) {
      console.error(error);
      alert('Failed to join game');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-xl">
            <Wallet className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-black tracking-tight bg-gradient-to-br from-foreground to-foreground/50 bg-clip-text text-transparent">
            Monopoly
          </h1>
          <p className="text-muted-foreground text-lg">
            Transaction Manager
          </p>
        </div>

        <Card className="border-border/50 shadow-2xl shadow-primary/5">
          <CardHeader>
            <CardTitle>Welcome</CardTitle>
            <CardDescription>Choose how you want to play</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              className="w-full h-14 text-lg font-semibold" 
              size="lg"
              onClick={handleHostGame}
              disabled={loading}
            >
              <Users className="mr-2 h-5 w-5" />
              Host New Game
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or join existing</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <Input 
                  placeholder="Enter 4-digit code" 
                  className="text-center text-lg tracking-widest uppercase font-mono"
                  maxLength={4}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                />
                <Button 
                  size="icon" 
                  className="shrink-0" 
                  disabled={joinCode.length < 4 || loading}
                  onClick={handleJoinGame}
                >
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>

              <Button 
                variant="outline" 
                className="w-full h-12"
                onClick={handleFindNearby}
                disabled={loading}
              >
                <MapPin className="mr-2 h-4 w-4" />
                Find Nearby Games
              </Button>
            </div>
            
            {showNearby && nearbyGames.length > 0 && (
               <div className="mt-4 space-y-2 animate-accordion-down overflow-hidden">
                 <p className="text-sm font-medium text-muted-foreground">Nearby Games:</p>
                 {nearbyGames.map(game => (
                   <Button key={game.code} variant="ghost" className="w-full justify-between h-auto py-3">
                      <div className="flex flex-col items-start">
                        <span className="font-semibold">{game.hostId}'s Game</span>
                        <span className="text-xs text-muted-foreground">Code: {game.code}</span>
                      </div>
                      <ArrowRight className="h-4 w-4" opacity={0.5} />
                   </Button>
                 ))}
               </div>
            )}
            
            {showNearby && nearbyGames.length === 0 && (
                <div className="mt-4 p-4 text-center text-sm text-muted-foreground bg-muted/50 rounded-lg">
                    No games found nearby.
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
