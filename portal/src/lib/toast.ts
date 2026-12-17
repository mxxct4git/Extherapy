export type ToastVariant = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

type ToastListener = (message: ToastMessage) => void;

const listeners = new Set<ToastListener>();
let nextId = 1;

function showToast(variant: ToastVariant, title: string, description?: string, duration = 4000) {
  const message: ToastMessage = { id: nextId++, title, description, variant, duration };
  listeners.forEach((listener) => listener(message));
  return message.id;
}

export const toast = {
  success: (title: string, description?: string) => showToast("success", title, description),
  error: (title: string, description?: string) => showToast("error", title, description, 5000),
  info: (title: string, description?: string) => showToast("info", title, description),
};

export function subscribeToToasts(listener: ToastListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
