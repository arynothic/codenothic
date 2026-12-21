import { SquareTerminal } from "lucide-react";
import Link from "next/link";

export function Brand() {
  return <Link href="/" className="brand"><span className="brand-icon"><SquareTerminal size={22} strokeWidth={2.1} /></span><span>codenothic<span className="brand-period">.</span></span></Link>;
}
