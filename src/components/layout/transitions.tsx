"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function PlatformMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <motion.main key={pathname} className="app-main" initial={{ opacity: 0.85 }} animate={{ opacity: 1 }} transition={{ duration: 0.17 }}>
    {children}
  </motion.main>;
}
