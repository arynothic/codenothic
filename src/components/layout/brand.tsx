import { Terminal } from "lucide-react";
import Link from "next/link";

export function Brand() {
  return <Link href="/" className="brand"><span className="brand-icon"><Terminal size={20} aria-hidden="true"/></span><span>codenothic<span className="brand-period">.</span></span></Link>;
}
