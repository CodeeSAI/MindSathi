import type { ReminderItem } from "../types";

export function getReminderDate() {
  return new Date().toLocaleDateString("en-CA");
}

export function readReminderSchedule(
  data: { reminders?: unknown; done?: unknown; dateKey?: unknown } | undefined,
  today = getReminderDate(),
): ReminderItem[] {
  if (!Array.isArray(data?.reminders)) return [];

  return data.reminders.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object") return [];
    const title = typeof entry.title === "string" ? entry.title : entry.label;
    if (typeof title !== "string" || !title.trim()) return [];

    const lower = title.toLowerCase();
    const category = entry.category === "Medicine" || entry.category === "Water" || entry.category === "Appointment"
      ? entry.category
      : lower.includes("medication") ? "Medicine"
      : /water|hydration/.test(lower) ? "Water" : "Appointment";
    const savedDone = Array.isArray(data.done) ? data.done[index] : undefined;
    return [{
      id: typeof entry.id === "string" ? entry.id : `r-${index}`,
      title,
      category,
      time: typeof entry.time === "string" ? entry.time : "",
      dosageOrDetail: typeof entry.dosageOrDetail === "string" ? entry.dosageOrDetail : "",
      repeat: typeof entry.repeat === "string" ? entry.repeat : "Daily",
      isCompleted: (!data.dateKey || data.dateKey === today) &&
        (savedDone ?? entry.isCompleted ?? entry.done) === true,
    }];
  });
}

export function reminderScheduleData(reminders: ReminderItem[], dateKey = getReminderDate()) {
  return { reminders, done: reminders.map((item) => item.isCompleted), dateKey };
}
