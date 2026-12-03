import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { getReminderDate, readReminderSchedule, reminderScheduleData } from "./reminderSchedule";
import type { ReminderItem } from "../types";

interface Completion {
  id: string;
  completed: boolean;
  token: string;
}

const running = new Map<string, Promise<void>>();
const keyFor = (uid: string) => `mindsathi:reminder-changes:${uid}`;

function readChanges(uid: string, day: string): Completion[] {
  const value = JSON.parse(localStorage.getItem(keyFor(uid)) ?? "null");
  return value?.day === day && Array.isArray(value.changes) ? value.changes : [];
}

export function applyPendingReminders(uid: string, day: string, items: ReminderItem[]) {
  try {
    const changes = new Map(readChanges(uid, day).map(({ id, completed }) => [id, completed]));
    return items.map((item) => ({ ...item, isCompleted: changes.get(item.id) ?? item.isCompleted }));
  } catch {
    return items;
  }
}

function writeChanges(uid: string, day: string, changes: Completion[]) {
  localStorage.setItem(keyFor(uid), JSON.stringify({ day, changes }));
}

async function updateCompletion(uid: string, day: string, change: Completion) {
  if (auth?.currentUser?.uid !== uid || day !== getReminderDate()) return;
  const schedule = doc(db, "patients", uid, "reminders", "today");
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(schedule);
    const items = readReminderSchedule(snapshot.data(), day);
    if (!items.some((item) => item.id === change.id)) return;
    const next = items.map((item) => item.id === change.id
      ? { ...item, isCompleted: change.completed }
      : item);
    transaction.set(schedule, { ...reminderScheduleData(next, day), updatedAt: serverTimestamp() }, { merge: true });
  });
}

export async function queuePatientReminder(uid: string, day: string, id: string, completed: boolean) {
  const change = { id, completed, token: crypto.randomUUID() };
  try {
    writeChanges(uid, day, [...readChanges(uid, day).filter((item) => item.id !== id), change]);
  } catch (error) {
    if (!navigator.onLine) throw error;
    await updateCompletion(uid, day, change);
    return;
  }
  if (navigator.onLine) await flushPatientReminders(uid);
}

export function flushPatientReminders(uid: string): Promise<void> {
  const existing = running.get(uid);
  if (existing) return existing;
  const sync = replay().finally(() => running.delete(uid));
  running.set(uid, sync);
  return sync;

  async function replay() {
    const day = getReminderDate();
    while (navigator.onLine && auth?.currentUser?.uid === uid) {
      const [change] = readChanges(uid, day);
      if (!change || day !== getReminderDate()) return;
      await updateCompletion(uid, day, change);
      if (day !== getReminderDate()) return;
      writeChanges(uid, day, readChanges(uid, day).filter((item) => item.token !== change.token));
    }
  }
}
