import type { Book } from "./model";

export function normalizeBookTitle(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/^(the|a)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// Hand-checked Open Library editions for books already on this shelf.
const familiarCovers: Record<string, number> = {
  "steve jobs": 12374726,
  "myth of sisyphus": 12727336,
  "da vinci code": 9255229,
  "quants": 6413966,
  "benjamin franklin": 541092,
  "courage to be disliked": 10328389,
  "notes from underground": 15711978,
  "notes from the underground": 15711978,
  "deep work": 7988607,
  "osho on ashtavakra": 12528041,
  "zero to one": 9002334,
  "black swan": 5721840,
  "atomic habits": 12539702,
};
const localCoverIds = new Set(Object.values(familiarCovers));

export function coverIdFor(book: Pick<Book, "title" | "coverId">): number | undefined {
  if (book.coverId === null) return undefined;
  return book.coverId ?? familiarCovers[normalizeBookTitle(book.title)];
}

export function coverUrl(id: number, size: "M" | "L" = "M"): string {
  if (localCoverIds.has(id)) return `/book-covers/${id}.jpg`;
  return `https://covers.openlibrary.org/b/id/${id}-${size}.jpg?default=false`;
}
