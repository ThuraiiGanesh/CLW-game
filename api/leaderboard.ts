import { getRedis, handleGetLeaderboard } from './_redis.js';

export async function GET(): Promise<Response> {
  try {
    const data = await handleGetLeaderboard(getRedis(), 50);
    return Response.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('GET /api/leaderboard failed:', err);
    return Response.json(
      { mode: 'unconfigured', totalPlayers: 0, entries: [], error: 'Leaderboard temporarily unavailable.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
