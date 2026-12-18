import assert from "node:assert/strict";
import test from "node:test";
import { activitySchedule, isPastActivity, melbourneDate } from "../src/lib/activityStatus.ts";

test("Melbourne midnight ends the last day in both summer and winter", () => {
  for (const [end_date, midnight] of [
    ["2026-12-18", "2026-12-18T13:00:00Z"],
    ["2026-06-18", "2026-06-18T14:00:00Z"],
  ]) {
    const activity = { end_date };
    const before = melbourneDate(new Date(Date.parse(midnight) - 1));
    assert.equal(before, end_date);
    assert.equal(isPastActivity(activity, before), false);
    assert.equal(isPastActivity(activity, melbourneDate(new Date(midnight))), true);
  }
});

test("a recurring activity stays current until its end date passes", () => {
  const today = "2026-01-01";
  const ongoing = { schedule_type: "recurring", end_date: null };
  assert.equal(isPastActivity(ongoing, today), false);
  assert.equal(isPastActivity({ ...ongoing, end_date: today }, today), false);
  assert.equal(isPastActivity({ ...ongoing, end_date: "2025-12-31" }, today), true);
});

test("display the selected schedule, falling back to the other language", () => {
  const zh = "每周六 19:30–21:30";
  const en = "Saturdays, 7:30–9:30 pm";
  const activity = { schedule_text_zh: zh, schedule_text_en: en };
  assert.equal(activitySchedule(activity, false), zh);
  assert.equal(activitySchedule(activity, true), en);
  assert.equal(activitySchedule({ ...activity, schedule_text_en: " " }, true), zh);
  assert.equal(activitySchedule({ ...activity, schedule_text_zh: null }, false), en);
  assert.equal(activitySchedule({ schedule_text_zh: null, schedule_text_en: null }, false), "");
});
