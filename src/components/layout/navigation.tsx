"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight, Bookmark, ChevronDown, Code2, LayoutGrid, Settings, Shield, Trophy, UserRoundPlus, Users } from "lucide-react";
import { Brand } from "./brand";
import { ThemeButton } from "./theme";
import { CommandMenu } from "./command-menu";
import { InboxPanel } from "./inbox";
import { AccountMenu } from "./account";
import { Button } from "@/components/ui/button";

const dashboard = { href: "/dashboard", title: "Dashboard", icon: LayoutGrid };
const publicLinks = [
  { href: "/problems", title: "Problems", icon: Code2 },
  { href: "/contests", title: "Contests", icon: Trophy },
  { href: "/leaderboard", title: "Leaderboard", icon: Users },
];
const accountLinks = [
  { href: "/problems?saved=1", title: "Bookmarks", icon: Bookmark },
  { href: "/settings", title: "Settings", icon: Settings },
];
const administration = { href: "/admin", title: "Administration", icon: Shield };

type Viewer = { handle: string; admin: boolean } | null;

function currentLocation(current: string, destination: string) {
  if (current === destination) return "page";
  if (current.startsWith(`${destination}/`)) return "location";
  return undefined;
}

function NavigationLinks({ viewer, current = "" }: { viewer: Viewer; current?: string }) {
  const primary = viewer ? [dashboard, ...publicLinks] : publicLinks;
  const secondary = viewer?.admin ? [...accountLinks, administration] : accountLinks;

  return <nav aria-label="Main navigation" className="main-links">
    {primary.map(({ href, title, icon: Icon }) => <Link href={href} key={href} aria-current={currentLocation(current, href)}>
      <Icon size={15} aria-hidden="true"/>{title}
    </Link>)}
    {viewer && <details
      className="navbar-more"
      key={current}
      data-active={secondary.some(({ href }) => currentLocation(current, href)) || undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.currentTarget.querySelector("summary")?.focus();
        event.currentTarget.open = false;
      }}
    >
      <summary>More <ChevronDown size={14} aria-hidden="true"/></summary>
      <div className="navbar-more-links">
        {secondary.map(({ href, title, icon: Icon }) => <Link href={href} key={href}
          aria-current={currentLocation(current, href)}
          onClick={(event) => {
            const menu = event.currentTarget.closest("details");
            if (menu) menu.open = false;
          }}
        ><Icon size={16} aria-hidden="true"/>{title}</Link>)}
      </div>
    </details>}
  </nav>;
}

function CurrentNavigationLinks({ viewer }: { viewer: Viewer }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const current = pathname === "/problems" && search.get("saved") === "1" ? "/problems?saved=1" : pathname;
  return <NavigationLinks viewer={viewer} current={current}/>;
}

export function Navigation({ viewer, marketing = false }: { viewer: Viewer; marketing?: boolean }) {
  return <header className={marketing ? "navbar marketing-nav" : "navbar"}>
    <div className="navbar-inner">
      <Brand/>
      <Suspense fallback={<NavigationLinks viewer={viewer}/>}>
        <CurrentNavigationLinks viewer={viewer}/>
      </Suspense>
      <div className="navbar-actions">
        <CommandMenu/>
        <ThemeButton/>
        {viewer ? <><InboxPanel dropdown/><AccountMenu handle={viewer.handle}/></> : <>
          <Link className="log-in" href="/sign-in">Log in</Link>
          <Button asChild size="small">
            <Link className="navbar-signup" href="/sign-up" aria-label="Get started">
              <span>Get started</span><ArrowUpRight className="navbar-signup-arrow" size={14} aria-hidden="true"/>
              <UserRoundPlus className="navbar-signup-compact" size={17} aria-hidden="true"/>
            </Link>
          </Button>
        </>}
      </div>
    </div>
  </header>;
}
