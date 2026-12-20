import { getRedis, handlePostScore } from './_redis.js';

const MAX_BODY_BYTES = 2048;

const RESPONSE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export async function POST(request: Request): Promise<Response> {
  try {
    // 1. Require JSON content type
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return Response.json(
        { error: 'Content-Type must be application/json.' },
        { status: 415, headers: RESPONSE_HEADERS },
      );
    }

    // 2. Same-origin check when Origin header is present
    const originHeader = request.headers.get('origin');
    if (originHeader) {
      const hostHeader = (
        request.headers.get('x-forwarded-host') ||
        request.headers.get('host') ||
        ''
      )
        .split(',')[0]
        .trim()
        .toLowerCase();
      try {
        const originHost = new URL(originHeader).host.toLowerCase();
        if (hostHeader && originHost !== hostHeader) {
          return Response.json(
            { error: 'Cross-origin submissions are not permitted.' },
            { status: 403, headers: RESPONSE_HEADERS },
          );
        }
      } catch {
        return Response.json(
          { error: 'Invalid Origin header.' },
          { status: 403, headers: RESPONSE_HEADERS },
        );
      }
    }

    // 3. Enforce request body size limit (2048 bytes)
    const contentLengthRaw = request.headers.get('content-length');
    if (contentLengthRaw !== null) {
      const contentLength = Number(contentLengthRaw);
      if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return Response.json(
          { error: 'Request payload is too large.' },
          { status: 413, headers: RESPONSE_HEADERS },
        );
      }
    }

    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return Response.json(
        { error: 'Request payload is too large.' },
        { status: 413, headers: RESPONSE_HEADERS },
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return Response.json(
        { error: 'Invalid JSON payload.' },
        { status: 400, headers: RESPONSE_HEADERS },
      );
    }

    // 4. Extract client IP for rate limiting (hashed before storage)
    const forwarded = request.headers.get('x-forwarded-for');
    const clientIp =
      (forwarded ? forwarded.split(',')[0].trim() : '') ||
      request.headers.get('x-real-ip')?.trim() ||
      undefined;

    const result = await handlePostScore(getRedis(), body, Date.now(), clientIp);
    return Response.json(result.payload, {
      status: result.status,
      headers: RESPONSE_HEADERS,
    });
  } catch (err) {
    console.error('POST /api/scores failed:', err);
    return Response.json(
      { error: 'Unable to save score right now.' },
      { status: 500, headers: RESPONSE_HEADERS },
    );
  }
}
