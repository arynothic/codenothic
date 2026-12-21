import Link from "next/link";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return <main className="shell"><EmptyState title="Page not found" description="This page may have moved or been removed."><Button asChild><Link href="/problems">Browse problems</Link></Button></EmptyState></main>;
}
