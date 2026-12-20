import { getRedis, handlePostScore } from './_redis.js';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => null);
    const result = await handlePostScore(getRedis(), body);
    return Response.json(result.payload, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('POST /api/scores failed:', err);
    return Response.json(
      { error: 'Unable to save score right now.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
