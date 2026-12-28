import { notFound, redirect } from "next/navigation";
import { findBibleBookBySlug } from "@/lib/bible-links";

export default async function BibleBookRedirectPage({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book } = await params;
  const found = findBibleBookBySlug(book);
  if (!found) notFound();
  redirect(`/biblia/${found.slug}/1`);
}
