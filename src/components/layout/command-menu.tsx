"use client";

import { ArrowUpRight, Command, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const destinations = [
  ["Problems", "/problems"], ["Contests", "/contests"], ["Leaderboard", "/leaderboard"],
  ["Dashboard", "/dashboard"], ["Profile settings", "/settings"], ["Notifications", "/notifications"],
];

export function CommandMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  function open() {
    dialog.current?.showModal();
    input.current?.focus();
  }
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close(); else open();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  const visible = destinations.filter(([title]) => title.toLowerCase().includes(value.toLowerCase()));
  return <>
    <button className="command-button" aria-label="Open command menu" onClick={open}><Search size={16}/><span>Quick search</span><kbd><Command size={11}/> K</kbd></button>
    <dialog className="command-dialog" ref={dialog} onClose={() => setValue("")} aria-label="Quick search">
      <form className="command-input" action="/problems" onSubmit={() => dialog.current?.close()}><Search size={19}/><input ref={input} name="q" placeholder="Search problems or jump to a page…" aria-label="Search" value={value} onChange={(event) => setValue(event.target.value)} /><kbd>Esc</kbd></form>
      {value.trim() && <Link className="command-result" href={`/problems?q=${encodeURIComponent(value)}`} onClick={() => dialog.current?.close()}>Search problems for “{value}”<ArrowUpRight size={15}/></Link>}
      {visible.map(([title, href]) => <Link className="command-result" href={href} key={href} onClick={() => dialog.current?.close()}>{title}<ArrowUpRight size={15}/></Link>)}
    </dialog>
  </>;
}
