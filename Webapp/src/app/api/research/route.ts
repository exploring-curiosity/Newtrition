import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("theme") ?? "metabolic";
  const q = searchParams.get("q") ?? undefined;

  const params = new URLSearchParams({ category });
  if (q) params.set("q", q);

  try {
    const res = await fetch(`${BACKEND_URL}/feed?${params.toString()}`, {
      next: { revalidate: 1800 },
    });

    if (!res.ok) {
      console.error("Backend /feed error:", res.status);
      return NextResponse.json({ insights: [] }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Backend unreachable:", error);
    return NextResponse.json({ insights: [] }, { status: 502 });
  }
}
