import type { Metadata } from "next";
import { AppProviders } from "@/components/layout/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "codenothic", template: "%s · codenothic" },
  description: "Sharpen your problem-solving skills, compete with developers, and become a better engineer.",
};

const themeScript = `try{var t=localStorage.getItem('codenothic-theme');document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}catch{}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head>
    <body><AppProviders clerkKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}>{children}</AppProviders></body>
  </html>;
}
