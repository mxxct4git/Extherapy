import type { Activity } from "@/types/activity";

const dateFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Australia/Melbourne",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function melbourneDate(now = new Date()) {
  return dateFormatter.format(now);
}

export function isPastActivity({ end_date }: Pick<Activity, "end_date">, today = melbourneDate()) {
  return !!end_date && end_date < today;
}

export function activitySchedule(activity: Activity, english: boolean) {
  const zh = activity.schedule_text_zh?.trim() || "";
  const en = activity.schedule_text_en?.trim() || "";
  return english ? en || zh : zh || en;
}
