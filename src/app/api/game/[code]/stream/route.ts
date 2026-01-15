import { NextRequest } from 'next/server';
import { gameStore } from '@/lib/server/store';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const code = (await params).code;
  const game = gameStore.getGame(code);

  if (!game) {
    return new Response('Game not found', { status: 404 });
  }

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      // Send initial state
      const sendState = (data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      
      sendState(game);

      // Subscribe to updates
      const unsubscribe = gameStore.subscribe(code, (newState) => {
        sendState(newState);
      });

      // Handle close
      request.signal.addEventListener('abort', () => {
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
