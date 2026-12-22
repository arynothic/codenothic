"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ClerkProvider } from "@clerk/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CircleCheck, CircleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: string; message: string; error?: boolean };
const ToastContext = createContext<(message: string, error?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const clerkAppearance = {
  variables: {
    colorPrimary: "var(--accent-solid)",
    colorPrimaryForeground: "var(--accent-foreground)",
    colorForeground: "var(--text)",
    colorMutedForeground: "var(--secondary)",
    colorNeutral: "var(--text)",
    colorBackground: "var(--surface)",
    colorMuted: "var(--elevated)",
    colorBorder: "var(--border)",
    colorInput: "var(--bg)",
    colorInputForeground: "var(--text)",
    colorDanger: "var(--error)",
    colorSuccess: "var(--success)",
    colorWarning: "var(--amber)",
    colorModalBackdrop: "var(--backdrop)",
    fontFamily: "var(--sans)",
  },
};

export function AppProviders({ children, clerkKey }: { children: ReactNode; clerkKey?: string }) {
  const [query] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const close = useCallback((id: string) => setToasts((items) => items.filter((item) => item.id !== id)), []);
  const toast = useCallback((message: string, error?: boolean) => {
    const id = crypto.randomUUID();
    setToasts((items) => [...items.slice(-3), { id, message, error }]);
    window.setTimeout(() => close(id), 4200);
  }, [close]);

  const content = <MotionConfig reducedMotion="user"><QueryClientProvider client={query}>
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite">
        <AnimatePresence initial={false}>{toasts.map((item) => <motion.div key={item.id} className="toast" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.18 }}>
          {item.error ? <CircleAlert size={18} className="error-text" /> : <CircleCheck size={18} className="success-text" />}
          <span>{item.message}</span>
          <button className="icon-button" aria-label="Dismiss notification" onClick={() => close(item.id)}><X size={15} /></button>
        </motion.div>)}</AnimatePresence>
      </div>
    </ToastContext.Provider>
  </QueryClientProvider></MotionConfig>;

  return clerkKey ? <ClerkProvider
    publishableKey={clerkKey}
    appearance={clerkAppearance}
    signInUrl="/sign-in"
    signUpUrl="/sign-up"
    signInFallbackRedirectUrl="/dashboard"
    signUpFallbackRedirectUrl="/onboarding"
  >{content}</ClerkProvider> : content;
}
