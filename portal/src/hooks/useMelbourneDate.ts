import { melbourneDate } from "@/lib/activityStatus";
import { useEffect, useState } from "react";

export function useMelbourneDate() {
  const [today, setToday] = useState(melbourneDate);

  useEffect(() => {
    // Melbourne midnight falls on a UTC hour boundary in both AEST and AEDT.
    let timer: number;
    const refresh = () => {
      setToday(melbourneDate());
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, 3_600_000 - Date.now() % 3_600_000);
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return today;
}
