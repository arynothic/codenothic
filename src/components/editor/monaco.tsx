"use client";

import { useEffect, useRef, useState } from "react";
import type { Theme } from "@/components/layout/theme";

type Editor = {
  dispose(): void; getValue(): string; setValue(value: string): void;
  getModel(): object | null;
  onDidChangeModelContent(listener: () => void): { dispose(): void };
  getAction(name: string): { run(): Promise<void> } | null;
};
type MonacoTheme = {
  base: "vs" | "vs-dark";
  inherit: boolean;
  rules: Array<{ token: string; foreground: string; fontStyle?: string }>;
  colors: Record<string, string>;
};
type Monaco = { editor: {
  create(element: HTMLElement, options: Record<string, unknown>): Editor;
  defineTheme(name: string, theme: MonacoTheme): void;
  setTheme(theme: string): void; setModelLanguage(model: object, language: string): void;
} };
type Loader = {
  (modules: string[], success: () => void, fail: (error: unknown) => void): void;
  config(paths: { paths: { vs: string } }): void;
};
type MonacoWindow = Window & { require?: Loader; monaco?: Monaco; MonacoEnvironment?: { getWorkerUrl(): string } };
let loading: Promise<Monaco> | undefined;

function defineTheme(monaco: Monaco, theme: Theme) {
  const name = theme === "dark" ? "codenothic-dark" : "codenothic-light";
  const style = getComputedStyle(document.documentElement);
  const color = (token: string) => style.getPropertyValue(token).trim();
  const foreground = color("--text");
  const accent = color("--accent");
  const border = color("--border");
  const surface = color("--surface");
  const elevated = color("--elevated");
  const muted = color("--muted");
  const background = color("--editor-background");

  monaco.editor.defineTheme(name, {
    base: theme === "dark" ? "vs-dark" : "vs",
    inherit: true,
    rules: [
      { token: "", foreground: foreground.slice(1) },
      { token: "comment", foreground: muted.slice(1), fontStyle: "italic" },
      { token: "keyword", foreground: accent.slice(1) },
      { token: "string", foreground: color("--success").slice(1) },
      { token: "number", foreground: color("--syntax-number").slice(1) },
      { token: "type", foreground: color("--amber").slice(1) },
      { token: "function", foreground: color("--syntax-function").slice(1) },
    ],
    colors: {
      "editor.background": background,
      "editor.foreground": foreground,
      "editorGutter.background": background,
      "editorCursor.foreground": accent,
      "editorLineNumber.foreground": muted,
      "editorLineNumber.activeForeground": foreground,
      "editor.lineHighlightBackground": surface,
      "editor.selectionBackground": accent + "32",
      "editor.inactiveSelectionBackground": accent + "1e",
      "editorError.foreground": color("--error"),
      "editorWarning.foreground": color("--amber"),
      "editorWidget.background": surface,
      "editorWidget.foreground": foreground,
      "editorWidget.border": border,
      "editorHoverWidget.background": surface,
      "editorHoverWidget.border": border,
      "editorSuggestWidget.background": surface,
      "editorSuggestWidget.foreground": foreground,
      "editorSuggestWidget.border": border,
      "editorSuggestWidget.selectedBackground": elevated,
      "focusBorder": accent,
      "input.background": background,
      "input.foreground": foreground,
      "input.border": color("--control-border"),
      "menu.background": surface,
      "menu.foreground": foreground,
      "menu.border": border,
      "menu.selectionBackground": elevated,
      "menu.selectionForeground": foreground,
      "menu.separatorBackground": border,
    },
  });
  return name;
}

function loadMonaco() {
  return loading ??= new Promise<Monaco>((resolve, reject) => {
    const browser = window as unknown as MonacoWindow;
    if (browser.monaco) return resolve(browser.monaco);
    const script = document.createElement("script");
    script.src = "/monaco/vs/loader.js";
    script.async = true;
    script.onerror = () => { script.remove(); reject(new Error("Editor assets unavailable")); };
    script.onload = () => {
      if (!browser.require) return reject(new Error("Could not load Monaco"));
      browser.require.config({ paths: { vs: "/monaco/vs" } });
      browser.MonacoEnvironment = { getWorkerUrl: () => "/monaco/vs/base/worker/workerMain.js" };
      browser.require(["vs/editor/editor.main"], () => {
        if (browser.monaco) resolve(browser.monaco); else reject(new Error("Could not initialize Monaco"));
      }, reject);
    };
    document.head.appendChild(script);
  });
}

export default function MonacoEditor({ value, update, language, theme, format }: {
  value: string; update: (value: string) => void; language: string; theme: Theme; format: number;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const current = useRef({ value, update, language, theme });
  const editor = useRef<Editor | null>(null);
  const toolkit = useRef<Monaco | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");

  useEffect(() => { current.current = { value, update, language, theme }; }, [value, update, language, theme]);
  useEffect(() => {
    let stopped = false;
    let disposeListener: (() => void) | undefined;
    const fallback = setTimeout(() => { if (!stopped && !editor.current) setStatus("fallback"); }, 3500);
    void loadMonaco().then((monaco) => {
      if (stopped || !holder.current) return;
      const latest = current.current;
      const instance = monaco.editor.create(holder.current, {
        value: latest.value, language: latest.language, theme: defineTheme(monaco, latest.theme),
        automaticLayout: true, minimap: { enabled: false }, fontSize: 14, fontFamily: "JetBrains Mono, monospace",
        insertSpaces: true, tabSize: 4, scrollBeyondLastLine: false, padding: { top: 14 }, ariaLabel: "Solution source code",
      });
      toolkit.current = monaco;
      editor.current = instance;
      const listener = instance.onDidChangeModelContent(() => {
        const next = instance.getValue();
        if (next !== current.current.value) current.current.update(next);
      });
      disposeListener = () => listener.dispose();
      setStatus("ready");
    }).catch(() => { if (!stopped) setStatus("fallback"); });
    return () => {
      stopped = true;
      clearTimeout(fallback);
      disposeListener?.();
      editor.current?.dispose();
      editor.current = null;
    };
  }, []);
  useEffect(() => {
    if (editor.current && editor.current.getValue() !== value) editor.current.setValue(value);
  }, [value]);
  useEffect(() => {
    const model = editor.current?.getModel();
    if (model) toolkit.current?.editor.setModelLanguage(model, language);
  }, [language]);
  useEffect(() => {
    const monaco = toolkit.current;
    if (monaco) monaco.editor.setTheme(defineTheme(monaco, theme));
  }, [theme]);
  useEffect(() => { if (format) void editor.current?.getAction("editor.action.formatDocument")?.run(); }, [format]);

  return <div className="editor-body">
    <div className="monaco-holder" ref={holder} hidden={status !== "ready"}/>
    {status !== "ready" && <textarea spellCheck={false} aria-label="Solution source code" className="editor-fallback" value={value} onChange={(event) => update(event.target.value)}/>}
  </div>;
}
