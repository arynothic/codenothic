"use client";

import { useEffect, useRef, useState } from "react";

type Editor = {
  dispose(): void; getValue(): string; setValue(value: string): void;
  getModel(): object | null;
  onDidChangeModelContent(listener: () => void): { dispose(): void };
  getAction(name: string): { run(): Promise<void> } | null;
};
type Monaco = { editor: {
  create(element: HTMLElement, options: Record<string, unknown>): Editor;
  setTheme(theme: string): void; setModelLanguage(model: object, language: string): void;
} };
type Loader = {
  (modules: string[], success: () => void, fail: (error: unknown) => void): void;
  config(paths: { paths: { vs: string } }): void;
};
type MonacoWindow = Window & { require?: Loader; monaco?: Monaco; MonacoEnvironment?: { getWorkerUrl(): string } };
let loading: Promise<Monaco> | undefined;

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
  value: string; update: (value: string) => void; language: string; theme: string; format: number;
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
        value: latest.value, language: latest.language, theme: latest.theme === "dark" ? "vs-dark" : "vs",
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
  useEffect(() => { toolkit.current?.editor.setTheme(theme === "dark" ? "vs-dark" : "vs"); }, [theme]);
  useEffect(() => { if (format) void editor.current?.getAction("editor.action.formatDocument")?.run(); }, [format]);

  return <div className="editor-body">
    <div className="monaco-holder" ref={holder} hidden={status !== "ready"}/>
    {status !== "ready" && <textarea spellCheck={false} aria-label="Solution source code" className="editor-fallback" value={value} onChange={(event) => update(event.target.value)}/>}
  </div>;
}
