import { getRedis, handleStaffWinners } from './_redis';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json().catch(() => null);
    const result = await handleStaffWinners(getRedis(), body);
    return Response.json(result.payload, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('POST /api/staff-winners failed:', err);
    return Response.json(
      { error: 'Unable to access staff winners panel.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
