import type { Activity } from "@/types/activity";

function melbourneNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Melbourne",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value || "";

  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    time: `${value("hour")}:${value("minute")}`,
  };
}

export function isPastActivity(
  activity: Pick<Activity, "start_date" | "end_date" | "start_time" | "end_time">,
  now = melbourneNow(),
) {
  const finalDate = activity.end_date || activity.start_date;
  if (!finalDate) return false;
  if (finalDate < now.date) return true;
  if (finalDate > now.date) return false;

  const finalTime = (activity.end_time || activity.start_time)?.slice(0, 5);
  return Boolean(finalTime && finalTime < now.time);
}
