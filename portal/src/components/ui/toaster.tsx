import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useEffect, useState } from "react";
import { subscribeToToasts, type ToastMessage } from "@/lib/toast";

function Toaster() {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  useEffect(() => subscribeToToasts((message) => {
    setMessages((current) => [...current.slice(-3), message]);
    window.setTimeout(() => {
      setMessages((current) => current.filter((item) => item.id !== message.id));
    }, message.duration);
  }), []);

  const dismiss = (id: number) => setMessages((current) => current.filter((message) => message.id !== id));

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col-reverse gap-3 sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-5 sm:w-[22rem]" aria-live="polite" aria-atomic="false">
      {messages.map((message) => {
        const Icon = message.variant === "success" ? CheckCircle2 : message.variant === "error" ? AlertCircle : Info;
        const colors = message.variant === "success"
          ? "border-emerald-200 text-emerald-700"
          : message.variant === "error"
            ? "border-red-200 text-red-700"
            : "border-primary/20 text-primary";

        return (
          <div key={message.id} role={message.variant === "error" ? "alert" : "status"} className={`pointer-events-auto animate-in fade-in slide-in-from-bottom-2 rounded-2xl border bg-white p-4 shadow-[0_16px_48px_rgba(20,75,63,0.16)] duration-200 sm:slide-in-from-top-2 ${colors}`}>
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-dark">{message.title}</p>
                {message.description && <p className="mt-1 text-xs leading-5 text-foreground/55">{message.description}</p>}
              </div>
              <button type="button" onClick={() => dismiss(message.id)} className="-mr-1 -mt-1 rounded-lg p-1.5 text-foreground/35 transition-colors hover:bg-secondary hover:text-primary" aria-label="Close notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { Toaster };
