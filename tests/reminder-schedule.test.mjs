import assert from "node:assert/strict";
import test from "node:test";
import { readReminderSchedule, reminderScheduleData } from "../src/services/reminderSchedule.ts";

const today = "2026-12-03";

test("keeps reminder IDs and categories across saves", () => {
  const schedule = [{
    id: "water-1", title: "Water break", category: "Water", time: "10:00",
    dosageOrDetail: "", repeat: "Daily", isCompleted: true,
  }];
  assert.deepEqual(readReminderSchedule(reminderScheduleData(schedule, today), today), schedule);
});

test("reads the legacy checklist and resets yesterday’s completion", () => {
  const legacy = {
    reminders: [{ label: "Hydration", time: "10:00", done: false }, null],
    done: [true],
    dateKey: "2026-12-02",
  };
  const [item] = readReminderSchedule(legacy, today);
  assert.equal(item.id, "r-0");
  assert.equal(item.category, "Water");
  assert.equal(item.isCompleted, false);
  assert.equal(readReminderSchedule(legacy, legacy.dateKey)[0].isCompleted, true);
});
