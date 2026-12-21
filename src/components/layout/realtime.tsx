"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Socket } from "socket.io-client";
import { z } from "zod";
import type { liveEventSchema } from "@/lib/events";
import { api } from "@/lib/client-api";

type Event = z.infer<typeof liveEventSchema>;
type Listener = (event: Event) => void;
type Connection = { connected: boolean; subscribe: (listener: Listener) => () => void };
const connection = createContext<Connection>({ connected: false, subscribe: () => () => {} });

export function Realtime({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const listeners = useRef(new Set<Listener>());
  useEffect(() => {
    const endpoint = process.env.NEXT_PUBLIC_GATEWAY_URL;
    if (!enabled || !endpoint) return;
    let socket: Socket | undefined;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const seen = new Set<string>();
    void import("socket.io-client").then(({ io }) => {
      if (stopped) return;
      socket = io(endpoint, {
        transports: ["websocket"],
        reconnectionDelay: 1000, reconnectionDelayMax: 15_000,
        auth: (send) => void api<{ ticket: string }>("/realtime/token", { method: "POST" })
          .then(send).catch(() => send({})),
      });
      socket.on("connect", () => setConnected(true));
      const reconnect = () => {
        clearTimeout(retry);
        retry = setTimeout(() => socket?.connect(), 3000);
      };
      socket.on("disconnect", (reason) => {
        setConnected(false);
        if (reason === "io server disconnect") reconnect();
      });
      socket.on("connect_error", () => {
        setConnected(false);
        if (!socket?.active) reconnect();
      });
      socket.on("event", (event: Event) => {
        if (seen.has(event.id)) return;
        seen.add(event.id);
        if (seen.size > 1000) seen.delete(seen.values().next().value!);
        for (const listener of listeners.current) listener(event);
      });
    });
    return () => {
      stopped = true;
      clearTimeout(retry);
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [enabled]);

  const value = useMemo(() => ({
    connected: enabled && connected,
    subscribe(listener: Listener) {
      const active = listeners.current;
      active.add(listener);
      return () => { active.delete(listener); };
    },
  }), [connected, enabled]);

  return <connection.Provider value={value}>{children}</connection.Provider>;
}

export function useRealtime() { return useContext(connection); }
