import Link from "next/link";
import { ArrowUpRight, Bell, Bookmark, Code2, LayoutGrid, Settings, Shield, Trophy, Users } from "lucide-react";
import { Brand } from "./brand";
import { ThemeButton } from "./theme";
import { CommandMenu } from "./command-menu";
import { AccountMenu } from "./account";
import { Button } from "@/components/ui/button";

export const links = [
  { href: "/problems", title: "Problems", icon: Code2 },
  { href: "/contests", title: "Contests", icon: Trophy },
  { href: "/leaderboard", title: "Leaderboard", icon: Users },
];

type Viewer = { handle: string; admin: boolean } | null;

export function Navigation({ viewer, marketing = false }: { viewer: Viewer; marketing?: boolean }) {
  return <header className={marketing ? "navbar marketing-nav" : "navbar"}>
    <div className="navbar-inner">
      <Brand />
      <nav aria-label="Main navigation" className="main-links">{links.map(({ href, title }) => <Link href={href} key={href}>{title}</Link>)}</nav>
      <div className="navbar-actions">
        <CommandMenu />
        <ThemeButton />
        {viewer ? <><Link href="/notifications" aria-label="Notifications" className="icon-button"><Bell size={17}/></Link><AccountMenu handle={viewer.handle}/></> : <>
          <Link className="log-in" href="/sign-in">Log in</Link>
          <Button asChild size="small"><Link href="/sign-up">Get started <ArrowUpRight size={14}/></Link></Button>
        </>}
      </div>
    </div>
  </header>;
}

export function Sidebar({ viewer }: { viewer: Viewer }) {
  const items = [
    ...(viewer ? [{ href: "/dashboard", title: "Dashboard", icon: LayoutGrid }] : []),
    ...links,
    ...(viewer ? [{ href: "/problems?saved=1", title: "Bookmarks", icon: Bookmark }, { href: "/settings", title: "Settings", icon: Settings }] : []),
    ...(viewer?.admin ? [{ href: "/admin", title: "Administration", icon: Shield }] : []),
  ];
  return <aside className="app-sidebar" aria-label="Workspace navigation">
    {items.map(({ href, title, icon: Icon }) => <Link href={href} key={href}><Icon size={17}/>{title}</Link>)}
  </aside>;
}
