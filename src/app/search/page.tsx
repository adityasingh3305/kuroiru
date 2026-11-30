import { Suspense } from "react";
import type { Metadata } from "next";
import SearchView from "@/components/anime/SearchView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Browse anime" };

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
      <SearchView />
    </Suspense>
  );
}
