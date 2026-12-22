"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

const media = "(prefers-color-scheme: light)";
const storage = "codenothic-theme";
const change = "codenothic-theme-change";

function current(): Theme {
  const theme = window.localStorage.getItem(storage);
  return theme === "light" || theme === "dark" ? theme : window.matchMedia(media).matches ? "light" : "dark";
}

function subscribe(callback: () => void) {
  const query = window.matchMedia(media);
  const update = () => {
    document.documentElement.dataset.theme = current();
    callback();
  };
  query.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener(change, update);
  return () => {
    query.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener(change, update);
  };
}

export function useTheme() {
  return useSyncExternalStore<Theme>(subscribe, current, () => "dark");
}

export function ThemeButton() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return <button className="icon-button" aria-label={`Switch to ${next} theme`} onClick={() => {
    window.localStorage.setItem(storage, next);
    window.dispatchEvent(new Event(change));
  }}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>;
}
