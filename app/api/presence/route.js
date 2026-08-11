import { NextResponse } from "next/server";

const activeVisitors = globalThis.roadwaysActiveVisitors ?? new Map();
globalThis.roadwaysActiveVisitors = activeVisitors;

const activeWindowMs = 45_000;

function removeInactiveVisitors(now) {
  for (const [visitorId, lastSeen] of activeVisitors) {
    if (now - lastSeen > activeWindowMs) activeVisitors.delete(visitorId);
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const visitorId = searchParams.get("visitorId");
  const now = Date.now();

  if (visitorId) activeVisitors.set(visitorId, now);
  removeInactiveVisitors(now);

  return NextResponse.json(
    { activeVisitors: activeVisitors.size },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
