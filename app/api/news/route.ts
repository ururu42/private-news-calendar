import { NextResponse } from "next/server";
import { getNews, clearNewsCache } from "@/lib/news";

export const dynamic = "force-dynamic";

/**
 * GET /api/news
 * Возвращает { items, sources: [{id, name, ok, error?, items}], fetchedAt, fromCache }.
 * ?refresh=1 — форсирует повторное обращение к источникам (обход кэша).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const force = url.searchParams.get("refresh") === "1";
  if (force) clearNewsCache();

  const data = await getNews(force);
  return NextResponse.json(data);
}
