"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="shell"><EmptyState title="Something went wrong" description="Try loading this page again."><Button onClick={reset}>Try again</Button></EmptyState></main>;
}
