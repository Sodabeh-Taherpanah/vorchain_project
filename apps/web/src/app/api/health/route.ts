// Liveness and readiness in one: the app has no database or upstream, so "the process answers"
// is the whole truth. Must never touch customer data.
export const dynamic = 'force-dynamic';

export function GET(): Response {
  return Response.json(
    { status: 'ok', uptimeSeconds: Math.round(process.uptime()) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
