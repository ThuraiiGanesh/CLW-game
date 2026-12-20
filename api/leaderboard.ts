import { getRedis, handleGetLeaderboard } from './_redis.js';

export async function GET(): Promise<Response> {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  try {
    const data = await handleGetLeaderboard(getRedis(), 50);
    return Response.json(data, { status: 200, headers });
  } catch (err) {
    console.error('GET /api/leaderboard failed:', err);
    return Response.json(
      { mode: 'unconfigured', totalPlayers: 0, entries: [], error: 'Leaderboard temporarily unavailable.' },
      { status: 500, headers },
    );
  }
}
