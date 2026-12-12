import { NextRequest, NextResponse } from "next/server";
import { normalizeBookTitle } from "@/bookCovers";

type SearchDoc = { title?: string; author_name?: string[]; cover_i?: number; key?: string };

export async function GET(request: NextRequest) {
  const title = (request.nextUrl.searchParams.get("title") ?? "").trim().slice(0, 120);
  const author = (request.nextUrl.searchParams.get("author") ?? "").trim().slice(0, 80);
  if (title.length < 2) return NextResponse.json({ covers: [] });
  const query = new URLSearchParams({ title, fields: "key,title,author_name,cover_i", limit: "20" });
  if (author) query.set("author", author);
  try {
    const response = await fetch(`https://openlibrary.org/search.json?${query}`, { signal: AbortSignal.timeout(7000), next: { revalidate: 86400 } });
    if (!response.ok) throw new Error("Cover search unavailable.");
    const data = await response.json() as { docs?: SearchDoc[] };
    const wanted = normalizeBookTitle(title);
    const covers = (data.docs ?? [])
      .filter((item): item is SearchDoc & { title: string; cover_i: number } => Boolean(item.title && Number.isInteger(item.cover_i)))
      .filter((item) => { const found = normalizeBookTitle(item.title); return found === wanted || found.startsWith(`${wanted} `) || wanted.startsWith(`${found} `); })
      .slice(0, 8)
      .map((item) => ({ id: item.cover_i, title: item.title, author: item.author_name?.[0] ?? "Unknown author" }));
    return NextResponse.json({ covers });
  } catch {
    return NextResponse.json({ covers: [], error: "Cover search is unavailable right now. You can still save the book." });
  }
}
