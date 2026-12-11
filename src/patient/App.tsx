import { Visual, gardenVisual } from "../components/Visual";
import React, { useEffect, useRef, useState } from "react";
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { useOnline } from "../useOnline";
import { getReminderDate, readReminderSchedule } from "../services/reminderSchedule";
import { applyPendingReminders, flushPatientReminders, queuePatientReminder } from "../services/patientReminderSync";
import type { ReminderItem } from "../types";
import { SosModal } from "../components/SosModal";
import {
  normalizeCognitiveGameResult,
  syncCanonicalCognitiveAIReport,
} from "../services/aiCognitiveReport";
import type { CognitiveAIReport } from "../services/aiCognitiveReport";
import { ACTIVE_SOS_ALERT_ID, createOrActivateSosAlert } from "../services/safetyAlertService";
import { getCachedWeather, setCachedWeather } from "../services/apiUsageGuard";
import { FocusFinder } from "./FocusFinder";
import { DailyLifeRecall } from "./DailyLifeRecall";
import { PatternPath } from "./PatternPath";
import { SaharaAiAssistant } from "./SaharaAiAssistant";
import {
  getDailyGameDifficulty,
  DifficultyLevel,
  getDailyAdaptiveLevel,
  saveDailyAdaptiveLevel,
  evaluateMemoryMatchPerformance,
  saveGameTelemetryWithSync,
  MemoryMatchLevel,
  AdaptiveResult,
  PAIRS_PER_LEVEL,
} from "../services/adaptiveCognitiveEngine";

import { Brain } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
type Screen =
  | "patient-home"
  | "brain-quest"
  | "games"
  | "memory-match"
  | "focus-finder"
  | "daily-life-recall"
  | "pattern-path"
  | "picture-recall"
  | "familiar-place"
  | "memory-garden"
  | "reminders"
  | "voice-assistant"
  | "patient-profile";

// ─── Shared Components ────────────────────────────────────────────────────────
function BottomNav({ active, onNav }: { active: string; onNav: (s: Screen) => void }) {
  const items = [
    { icon: "home", label: "Home", screen: "patient-home" as Screen, activeColor: "text-[#2F7D32]" },
    { icon: "game", label: "Games", screen: "games" as Screen, activeColor: "text-[#6956B6]" },
    { icon: "seedling", label: "Garden", screen: "memory-garden" as Screen, activeColor: "text-[#2F7D32]" },
    { icon: "alarm-clock", label: "Reminders", screen: "reminders" as Screen, activeColor: "text-[#C58A17]" },
    { icon: "user", label: "Profile", screen: "patient-profile" as Screen, activeColor: "text-[#3179A8]" },
  ];
  return (
    <div className="ms-bottom-nav flex pb-5 pt-2 px-2 z-30">
      {items.map(item => {
        const isActive = active === item.screen;
        return (
          <button
            key={item.screen}
            type="button"
            onClick={() => onNav(item.screen)}
            aria-label={item.label}
            className={`min-h-12 flex-1 flex flex-col items-center justify-center gap-1 py-1 rounded-2xl transition-all cursor-pointer ${
              isActive ? `${item.activeColor} ms-nav-active-pill font-bold` : "text-[#4F5A50] hover:text-[#182019]"
            }`}
          >
            <span className="text-2xl leading-none"><Visual id={item.icon} /></span>
            <span className={`text-[12px] leading-tight ${isActive ? "font-bold text-[#182019]" : "font-medium"}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
function GamesLibrary({ onNav, practice }: { onNav: (s: Screen) => void; practice: boolean }) {
  const games = [
    {
      id: "memory-match" as Screen,
      title: "Memory Match",
      description: "Match cards and train your memory",
      icon: "cards",
      color: "from-purple-500 to-indigo-600",
    },
    {
      id: "focus-finder" as Screen,
      title: "Focus Finder",
      description: "Find the target and improve attention",
      icon: "focus",
      color: "from-teal-500 to-cyan-600",
    },
    {
      id: "daily-life-recall" as Screen,
      title: "Daily Life Recall",
      description: "Remember everyday routine activities",
      icon: "calendar",
      color: "from-amber-500 to-orange-600",
    },
    {
      id: "pattern-path" as Screen,
      title: "Pattern Path",
      description: "Follow patterns and build reasoning",
      icon: "puzzle",
      color: "from-sky-500 to-blue-600",
    },
    {
      id: "picture-recall" as Screen,
      title: "Picture Recall",
      description: "Remember familiar pictures and objects",
      icon: "picture-frame",
      color: "from-pink-500 to-rose-600",
    },
    {
      id: "familiar-place" as Screen,
      title: "Familiar Place",
      description: "Recognize familiar places and memories",
      icon: "map",
      color: "from-emerald-500 to-green-600",
    },
  ];

  return (
    <div className="ms-games-library h-full flex flex-col bg-[#FFFDF1] overflow-y-auto">
      
      {/* Header */}
      <div className="ms-patient-header px-5 pt-4 pb-6 rounded-b-[32px] shadow-md">
        <div className="flex items-center gap-3">
          {!practice && <button
            aria-label="Back to home"
            onClick={() => onNav("patient-home")}
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-xl transition active:scale-95 cursor-pointer"
          >
            ←
          </button>}

          <div>
            <p className="text-[#EAF5E8] text-sm font-medium">
              Cognitive Training
            </p>

            <h1 className="text-2xl font-extrabold text-white">
              All Games <Visual id="brain" />
            </h1>
          </div>
        </div>

        <p className="text-[#EAF5E8]/90 text-sm mt-3">
          Choose an activity to exercise your memory, focus and thinking.
        </p>
      </div>

      {/* Games */}
      <div className="ms-games-grid p-5 pb-8">
        {games.map((game) => (
          <button
            key={game.id}
            onClick={() => onNav(game.id)}
            className="ms-glass ms-game-card ms-glass--purple w-full text-left bg-white rounded-3xl p-4 shadow-sm border border-gray-100"
          >
            <div className="flex items-center gap-4">
              
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center text-3xl shadow-sm flex-shrink-0`}
              >
                <Visual id={game.icon} />
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="text-base font-bold text-gray-800">
                  {game.title}
                </h2>

                <p className="text-sm text-gray-500 mt-1 leading-snug">
                  {game.description}
                </p>
              </div>

              <div className="text-gray-400 text-lg flex-shrink-0">
                →
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function BackButton({ onBack, light = false }: { onBack: () => void; light?: boolean }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${
        light ? "bg-white/20 hover:bg-white/30 text-white" : "bg-white hover:bg-gray-50 text-[#182019] shadow-sm border border-gray-100"
      }`}
    >
      <span className="text-xl leading-none">←</span>
    </button>
  );
}

function getLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getMondayWeekId(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return getLocalDateKey(monday);
}

function calculateWeeklyDashboardStats(gameDocs: any[], now: Date) {
  const periodId = getMondayWeekId(now);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = getLocalDateKey(today);
  const completedDates = new Set<string>();
  const todayGames = new Set<string>();
  let totalStars = 0;

  gameDocs.forEach((gameDoc) => {
    const data = gameDoc.data();
    const completedAt =
      data.completedAt?.toDate?.() ||
      (data.completedAt instanceof Date
        ? data.completedAt
        : typeof data.timestamp === "number"
        ? new Date(data.timestamp)
        : null);

    if (!(completedAt instanceof Date) || Number.isNaN(completedAt.getTime())) {
      return;
    }

    if (getMondayWeekId(completedAt) !== periodId) return;

    totalStars += Number(data.starsEarned || data.stars || 0);
    const completedDateKey = getLocalDateKey(completedAt);
    completedDates.add(completedDateKey);

    if (completedDateKey === todayKey) {
      todayGames.add(String(data.gameName || data.gameType || "Cognitive Game"));
    }
  });

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const startDate = completedDates.has(todayKey)
    ? today
    : completedDates.has(getLocalDateKey(yesterday))
    ? yesterday
    : null;

  let streak = 0;
  if (startDate) {
    const checkDate = new Date(startDate);
    while (completedDates.has(getLocalDateKey(checkDate))) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
  }

  return {
    periodId,
    stars: totalStars,
    streak,
    badges: Math.min(todayGames.size + (streak >= 3 ? 1 : 0), 6),
    todayGames,
  };
}

// ─── Patient Home ─────────────────────────────────────────

function PatientHome({ onNav }: { onNav: (s: Screen) => void }) {
  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
      ? "Good afternoon"
      : "Good evening";

  const [stars, setStars] = useState(0);
  const [streak, setStreak] = useState(0);
  const [badges, setBadges] = useState(0);
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [sosAlertStatus, setSosAlertStatus] = useState<"active" | "resolved" | null>(null);
  const [todayCompletedGames, setTodayCompletedGames] =
    useState<Set<string>>(new Set());
    const [aiReport, setAiReport] = useState<CognitiveAIReport | null>(null);

  const [upcomingReminder, setUpcomingReminder] = useState<{
    title: string;
    time: string;
  } | null>(null);

  const memoryLevel =
    getDailyGameDifficulty("memory-match");

  const focusLevel =
    getDailyGameDifficulty("focus-finder");

  const recallLevel =
    getDailyGameDifficulty("daily-life-recall");

  const patternLevel =
    getDailyGameDifficulty("pattern-path");

  useEffect(() => {
    const patient = auth?.currentUser;
    if (!patient) return;

    return onSnapshot(
      doc(db, "patients", patient.uid, "safetyAlerts", ACTIVE_SOS_ALERT_ID),
      (snapshot) => {
        const status = snapshot.data()?.status;
        setSosAlertStatus(status === "active" || status === "resolved" ? status : null);
      },
      (error) => console.error("Patient SOS listener failed:", error)
    );
  }, []);

  useEffect(() => {
    let isMounted = true;
    let unsubscribeReport: (() => void) | undefined;
    let unsubscribeGameResults: (() => void) | undefined;
    let mondayResetTimeout: number | undefined;
    let latestGameDocs: any[] = [];

    const loadDashboardData = async () => {
      const user = auth?.currentUser;

      if (!user) return;

      const periodStorageKey = `patient-dashboard-weekly-period:${user.uid}`;
      const refreshWeeklyStats = (gameDocs: any[]) => {
        const stats = calculateWeeklyDashboardStats(gameDocs, new Date());

        try {
          const storedPeriod = window.localStorage.getItem(periodStorageKey);
          if (storedPeriod !== stats.periodId) {
            setStars(0);
            setStreak(0);
            setBadges(0);
            window.localStorage.setItem(periodStorageKey, stats.periodId);
          }
        } catch {
          // Firestore results still allow the weekly stats to be recalculated.
        }

        setStars(stats.stars);
        setStreak(stats.streak);
        setBadges(stats.badges);
        setTodayCompletedGames(stats.todayGames);
      };

      const scheduleMondayReset = () => {
        const now = new Date();
        const daysUntilMonday = (8 - now.getDay()) % 7 || 7;
        const nextMonday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + daysUntilMonday
        );
        nextMonday.setHours(0, 0, 0, 0);

        mondayResetTimeout = window.setTimeout(() => {
          if (!isMounted) return;
          refreshWeeklyStats(latestGameDocs);
          scheduleMondayReset();
        }, nextMonday.getTime() - now.getTime());
      };

      refreshWeeklyStats([]);
      scheduleMondayReset();

      try {
        unsubscribeReport = onSnapshot(
          doc(db, "users", user.uid),
          (userSnapshot) => {
            if (isMounted) {
              setAiReport(userSnapshot.data()?.cognitiveReport ?? null);
            }
          },
          (error) => console.error("Patient cognitive report listener failed:", error)
        );

        unsubscribeGameResults = onSnapshot(
          collection(db, "patients", user.uid, "gameResults"),
          (gameSnapshot) => {
            if (!isMounted) return;
            latestGameDocs = gameSnapshot.docs;
            refreshWeeklyStats(latestGameDocs);
          },
          (error) => console.error("Patient game results listener failed:", error)
        );

        // ─── Reminder ──────────────────────────

        const reminderSnapshot = await getDoc(
          doc(
            db,
            "patients",
            user.uid,
            "reminders",
            "today"
          )
        );

        if (reminderSnapshot.exists()) {
          const reminderData =
            reminderSnapshot.data();

          const reminderList =
            Array.isArray(
              reminderData.reminders
            )
              ? reminderData.reminders
              : [];

          const doneList =
            Array.isArray(
              reminderData.done
            )
              ? reminderData.done
              : [];

          const pending = reminderList
            .map(
              (item: any, index: number) => ({
                title: String(
                  item.label ||
                    item.title ||
                    "Reminder"
                ),
                time: String(
                  item.time || ""
                ),
                done: Boolean(
                  doneList[index]
                ),
              })
            )
            .filter(
              (item) => !item.done
            );

          setUpcomingReminder(
            pending.length > 0
              ? {
                  title: pending[0].title,
                  time: pending[0].time,
                }
              : null
          );
        }
      } catch (error) {
        console.error(
          "Failed to load dashboard:",
          error
        );
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
      unsubscribeReport?.();
      unsubscribeGameResults?.();
      if (mondayResetTimeout !== undefined) {
        window.clearTimeout(mondayResetTimeout);
      }
    };
  }, []);

  // ─── Four Cognitive Activities ───────────────

  const fourGames = [
    {
      id: "memory-match" as Screen,
      title: "Memory Match",
      domain: "Working Memory",
      desc: "Card matching & visual pairs",
      icon: "cards",
      level: memoryLevel,
      bg: "bg-violet-50/80",
      border: "border-violet-200/70",
      isCompleted:
        todayCompletedGames.has(
          "Memory Match"
        ),
    },
    {
      id: "focus-finder" as Screen,
      title: "Focus Finder",
      domain: "Attention Focus",
      desc: "Find the matching picture",
      icon: "focus",
      level: focusLevel,
      bg: "bg-sky-50/80",
      border: "border-sky-200/70",
      isCompleted:
        todayCompletedGames.has(
          "Focus Finder"
        ),
    },
    {
      id: "daily-life-recall" as Screen,
      title: "Daily Life Recall",
      domain: "Routine Recall",
      desc: "Order everyday routine steps",
      icon: "calendar",
      level: recallLevel,
      bg: "bg-amber-50/80",
      border: "border-amber-200/70",
      isCompleted:
        todayCompletedGames.has(
          "Daily Life Recall"
        ),
    },
    {
      id: "pattern-path" as Screen,
      title: "Pattern Path",
      domain: "Pattern Logic",
      desc: "Visual sequence reasoning",
      icon: "puzzle",
      level: patternLevel,
      bg: "bg-rose-50/80",
      border: "border-rose-200/70",
      isCompleted:
        todayCompletedGames.has(
          "Pattern Path"
        ),
    },
  ];

  const completedCount =
    fourGames.filter(
      (game) => game.isCompleted
    ).length;

  const progress =
    (completedCount / 4) * 100;

  const nextGame =
    fourGames.find(
      (game) => !game.isCompleted
    ) || fourGames[0];

  return (
    <div className="h-full flex flex-col bg-[#FFFDF1] overflow-y-auto">

      {/* ─── Header ─────────────────────────────── */}

      <div className="ms-patient-header px-5 pt-3 pb-5 rounded-b-[32px] shadow-md">

        <div className="flex items-center justify-between mb-3">

          <div>
            <p className="text-[#EAF5E8] text-sm font-medium">
              {greeting},
            </p>

            <h1 className="text-3xl font-extrabold text-white leading-tight">
              {auth?.currentUser?.displayName || "Welcome back"} <Visual id="hand" />
            </h1>

            <p className="text-[#EAF5E8]/90 text-sm mt-0.5">
              Ready for today's cognitive journey?
            </p>
          </div>

          <button
            onClick={() =>
              onNav("patient-profile")
            }
            className="w-14 h-14 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 flex items-center justify-center shadow-sm transition active:scale-95 cursor-pointer"
            aria-label="View Patient Profile"
          >
            <span className="text-3xl">
              <Visual id="user" />
            </span>
          </button>

        </div>

        {/* Stats */}

        <div className="flex gap-2.5 mt-2">

          <div className="ms-stat-panel ms-stat-panel--stars flex-1 rounded-2xl px-3 py-2.5 flex items-center gap-2">
            <span className="ms-stat-icon ms-stat-icon--stars text-xl">
              <Visual id="star" />
            </span>

            <div className="min-w-0">
              <p className="text-[#182019] font-black text-lg leading-tight">
                {stars}
              </p>

              <p className="text-[#4F5A50] text-xs font-semibold">
                Stars
              </p>
            </div>
          </div>

          <div className="ms-stat-panel ms-stat-panel--streak flex-1 rounded-2xl px-3 py-2.5 flex items-center gap-2">
            <span className="ms-stat-icon ms-stat-icon--streak text-xl">
              <Visual id="flame" />
            </span>

            <div className="min-w-0">
              <p className="text-[#182019] font-black text-lg leading-tight">
                {streak} d
              </p>

              <p className="text-[#4F5A50] text-xs font-semibold">
                Streak
              </p>
            </div>
          </div>

          <div className="ms-stat-panel ms-stat-panel--badges flex-1 rounded-2xl px-3 py-2.5 flex items-center gap-2">
            <span className="ms-stat-icon ms-stat-icon--badges text-xl">
              <Visual id="medal" />
            </span>

            <div className="min-w-0">
              <p className="text-[#182019] font-black text-lg leading-tight">
                {badges}
              </p>

              <p className="text-[#4F5A50] text-xs font-semibold">
                Badges
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* ─── Main Content ──────────────────────── */}

      <div className="ms-patient-content px-5 pt-4 pb-5 flex flex-col gap-4">

        {/* Today's Cognitive Journey */}

        <div
          className="ms-glass ms-card-lift w-full rounded-3xl p-5 shadow-sm border border-white/80"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 92% 12%, rgba(244, 124, 108, 0.08), transparent 45%), radial-gradient(ellipse at 8% 88%, rgba(155, 138, 251, 0.08), transparent 45%), linear-gradient(145deg, rgba(255, 255, 255, 0.90), rgba(255, 253, 241, 0.78))",
          }}
        >

          <div className="flex items-start justify-between">

            <div>
              <p className="text-[#2F7D32] text-xs font-bold uppercase tracking-wider">
                <Visual id="sparkles" /> Today's Journey
              </p>

              <h2 className="text-2xl font-extrabold text-[#182019] mt-1">
                Today's Cognitive Journey
              </h2>

              <p className="text-[#4F5A50] text-sm mt-0.5">
                4 personalized activities
              </p>
            </div>

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-100 via-pink-100 to-purple-100 border border-rose-200/60 shadow-xs flex items-center justify-center text-4xl flex-shrink-0">
              <Visual id="brain" />
            </div>

          </div>

          {/* Progress */}

          <div className="mt-5">

            <div className="flex justify-between text-[#4F5A50] text-sm mb-2 font-medium">
              <span>
                {completedCount} of 4 completed
              </span>

              <span className="font-bold text-[#182019]">
                {Math.round(progress)}%
              </span>
            </div>

            <div className="h-2.5 bg-slate-200/70 rounded-full overflow-hidden">

              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-[#2F7D32] rounded-full transition-all duration-500"
                style={{
                  width: `${progress}%`,
                }}
              />

            </div>

          </div>

          {/* Journey Steps */}

          <div className="grid grid-cols-4 gap-2 mt-5">

            {fourGames.map(
              (game) => {
                const isNext = game.id === nextGame.id;
                const iconColorStyle =
                  game.id === "memory-match"
                    ? "bg-[#FFE3DC] text-[#A84E31] border-[#F47C6C]/40"
                    : game.id === "focus-finder"
                    ? "bg-[#E6F2FF] text-[#3179A8] border-[#6EA8D9]/40"
                    : game.id === "daily-life-recall"
                    ? "bg-[#FFF0C7] text-[#94650D] border-[#F4B942]/40"
                    : "bg-[#EEE9FF] text-[#6956B6] border-[#9B8AFB]/40";

                return (
                  <button
                    key={game.id}
                    onClick={() =>
                      onNav(game.id)
                    }
                    className="flex flex-col items-center gap-1.5 flex-1 p-1 rounded-2xl hover:bg-white/40 transition active:scale-95 cursor-pointer"
                  >

                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-xl border transition-all ${
                        game.isCompleted
                          ? "bg-[#2F7D32] text-white border-[#2F7D32] shadow-sm"
                          : isNext
                          ? `${iconColorStyle} ring-2 ring-[#2F7D32] ring-offset-2 shadow-sm`
                          : `${iconColorStyle} opacity-90`
                      }`}
                    >
                      {game.isCompleted
                        ? "✓"
                        : <Visual id={game.icon} />}
                    </div>

                    <span className="text-xs text-[#182019] text-center leading-tight font-semibold px-0.5">
                      {game.title.split(" ")[0]}
                    </span>

                  </button>
                );
              }
            )}

          </div>

          {/* Continue */}

          {completedCount < 4 && (
            <button
              onClick={() =>
                onNav(nextGame.id)
              }
              className="ms-btn-journey w-full min-h-12 mt-5 rounded-2xl py-3.5 px-6 font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue Journey</span>
              <span className="text-lg">→</span>
            </button>
          )}

          {completedCount === 4 && (
            <div className="ms-glass ms-glass--green mt-5 rounded-2xl p-4 text-center text-[#182019] border border-emerald-200">
              <span className="text-2xl"><Visual id="party" /></span>
              <p className="font-bold mt-1 text-[#2F7D32]">
                Amazing work today!
              </p>
            </div>
          )}

        </div>

        {/* Upcoming Reminder */}

        {upcomingReminder && (
          <button
            onClick={() =>
              onNav("reminders")
            }
            className="ms-glass ms-glass--amber ms-card-lift w-full border border-amber-200/80 rounded-3xl p-5 text-left flex items-center gap-4 cursor-pointer"
          >

            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-3xl shadow-sm flex-shrink-0 text-white">
              <Visual id="medicine" />
            </div>

            <div className="flex-1 min-w-0">

              <p className="text-[#8A4B08] text-xs font-bold uppercase tracking-wider">
                Upcoming reminder
              </p>

              <h3 className="text-[#182019] text-lg font-bold truncate mt-0.5">
                {upcomingReminder.title}
              </h3>

              <p className="text-[#4F5A50] text-sm mt-0.5">
                Today • {upcomingReminder.time}
              </p>

            </div>

            <span className="text-amber-600 font-bold text-xl flex-shrink-0">
              →
            </span>

          </button>
        )}

        {/* AI Cognitive Report */}
        {aiReport && (
          <div
            onClick={() => onNav("games")}
            className="ms-glass ms-glass--purple ms-card-lift border border-purple-200/70 rounded-3xl p-5 text-[#182019] shadow-sm cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide font-bold text-violet-800">
                  Game Activity Report
                </p>

                <div className="flex items-baseline gap-2 mt-1">
                  <span className="ms-score-enter text-3xl font-black text-[#2F7D32]">
                    {aiReport.overallScore}/100
                  </span>

                  <span className="text-xs bg-violet-100/80 text-violet-800 px-2.5 py-1 rounded-full font-bold">
                    {aiReport.totalSessions ?? aiReport.sourceGameCount ?? "—"} sessions
                  </span>
                </div>
              </div>

              <div className="w-12 h-12 rounded-2xl bg-violet-100 border border-violet-200/60 flex items-center justify-center text-violet-700 shadow-xs flex-shrink-0">
                <Brain className="w-7 h-7 text-violet-700" />
              </div>
            </div>

            <p className="text-sm text-[#4F5A50] mt-3 leading-relaxed">
              {aiReport.summary}
            </p>

            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/70"
              role="progressbar"
              aria-label="Overall cognitive game performance"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={aiReport.overallScore}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#2F7D32] transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, aiReport.overallScore))}%` }}
              />
            </div>

            {aiReport.strengths?.length > 0 && (
              <p className="text-xs text-[#4F5A50] mt-2.5">
                <span className="font-bold text-[#182019]">Strengths: </span>
                {aiReport.strengths.slice(0, 2).map((item: any) => typeof item === "string" ? item : item.observation).filter(Boolean).join(" ")}
              </p>
            )}
            {aiReport.areasToImprove?.length > 0 && (
              <p className="text-xs text-[#4F5A50] mt-1.5">
                <span className="font-bold text-[#182019]">Try next: </span>
                {aiReport.areasToImprove.slice(0, 2).map((item: any) => item.observation).join(" ")}
              </p>
            )}
            {aiReport.personalizedRecommendations?.length > 0 && (
              <p className="text-xs text-[#4F5A50] mt-1.5">
                {aiReport.personalizedRecommendations[0]}
              </p>
            )}
            {aiReport.trendExplanation && (
              <p className="text-xs text-[#4F5A50] mt-1.5">{aiReport.trendExplanation}</p>
            )}
            {aiReport.domainInsights?.slice(0, 2).map((insight) => (
              <p key={insight.domain} className="text-xs text-[#4F5A50] mt-1">
                <span className="font-semibold text-[#182019]">{insight.domain}:</span> {insight.observation}
              </p>
            ))}
            <p className="text-xs text-[#2F7D32] font-bold mt-3">{aiReport.encouragement}</p>
          </div>
        )}
        {!aiReport && (
          <p className="text-sm text-[#667066] italic">
            Your personalized report will be available after more activity.
          </p>
        )}

        {/* Cognitive Activities */}

        <div>

          <div className="flex items-center justify-between mb-3">

            <div>
              <h2 className="text-xl font-extrabold text-[#182019]">
                Cognitive Activities
              </h2>

              <p className="text-sm text-[#4F5A50]">
                Personalized activity suggestions
              </p>
            </div>

            <button
              onClick={() =>
                onNav("games")
              }
              className="text-[#2F7D32] hover:text-[#245F2B] font-bold text-sm cursor-pointer"
            >
              See all →
            </button>

          </div>

          <div className="grid grid-cols-2 gap-3">

            {fourGames.map(
              (game) => (
                <button
                  key={game.id}
                  onClick={() =>
                    onNav(game.id)
                  }
                  className={`ms-game-card ms-glass ms-glass--${game.id === "memory-match" ? "purple" : game.id === "focus-finder" ? "blue" : game.id === "daily-life-recall" ? "peach" : "amber"} ${game.bg} ${game.border} border rounded-3xl p-4 text-left shadow-sm cursor-pointer`}
                >

                  <div className="flex items-start justify-between">

                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-2xl shadow-sm border border-slate-100">
                      <Visual id={game.icon} />
                    </div>

                    {game.isCompleted && (
                      <span className="w-7 h-7 rounded-full bg-[#2F7D32] text-white flex items-center justify-center text-sm font-bold shadow-xs">
                        ✓
                      </span>
                    )}

                  </div>

                  <h3 className="font-bold text-[#182019] mt-3 leading-tight">
                    {game.title}
                  </h3>

                  <p className="text-[#4F5A50] text-xs mt-1 font-medium">
                    {game.domain}
                  </p>

                  <p className="text-[#667066] text-xs mt-2 leading-relaxed">
                    {game.desc}
                  </p>

                  <div className="flex items-center justify-between mt-3">

                    <span className="px-2.5 py-1 rounded-full bg-white text-[#182019] text-xs font-bold border border-slate-200/60 shadow-2xs">
                      Level {game.level}
                    </span>

                    <span className="text-[#4F5A50] font-bold">
                      →
                    </span>

                  </div>

                  {game.isCompleted && (
                    <p className="text-[#2F7D32] text-xs font-bold mt-2">
                      Completed today
                    </p>
                  )}

                </button>
              )
            )}

          </div>

        </div>

        {/* Memory Garden */}

        <button
          onClick={() =>
            onNav("memory-garden")
          }
          className="ms-glass ms-glass--green ms-card-lift w-full border border-emerald-200/80 rounded-3xl p-5 text-left cursor-pointer"
        >

          <div className="flex items-center gap-4">

            <div className="w-14 h-14 rounded-2xl bg-emerald-100/90 border border-emerald-200/60 flex items-center justify-center text-3xl shadow-xs flex-shrink-0">
              <Visual id="seedling" />
            </div>

            <div className="flex-1 min-w-0">

              <h2 className="text-lg font-extrabold text-[#182019]">
                Memory Garden
              </h2>

              <p className="text-sm text-[#4F5A50] mt-0.5">
                Water your garden and watch your memories grow.
              </p>

            </div>

            <span className="text-emerald-700 font-bold text-xl flex-shrink-0">
              →
            </span>

          </div>

        </button>

        {/* Sahara.AI + SOS */}

        <div className="grid grid-cols-2 gap-3">

          <button
            onClick={() =>
              onNav("voice-assistant")
            }
            className="ms-glass ms-glass--purple ms-card-lift bg-violet-50/70 border border-violet-200/70 rounded-3xl p-5 text-left cursor-pointer"
          >

            <span className="text-3xl">
              <Visual id="brain" />
            </span>

            <h3 className="font-extrabold text-[#182019] mt-3">
              Sahara guide
            </h3>

            <p className="text-xs text-[#4F5A50] mt-1 leading-snug">
              Talk, ask questions and get help.
            </p>

          </button>

          <button
            onClick={() =>
              setIsSosModalOpen(true)}
            className="ms-glass ms-card-lift border border-rose-200/70 rounded-3xl p-5 text-left cursor-pointer"
            style={{"--ms-glass-tint":"rgb(232 64 64 / 6%)"} as React.CSSProperties}
          >

            <span className="text-3xl">
              <Visual id="emergency" />
            </span>

            <h3 className="font-extrabold text-rose-700 mt-3">
              {sosAlertStatus === "active" ? "SOS Active" : "SOS Help"}
            </h3>

            <p className="text-xs text-[#667066] mt-1 leading-snug">
              {sosAlertStatus === "active"
                ? "Your caregiver can see this active alert."
                : sosAlertStatus === "resolved"
                ? "Your caregiver resolved the last SOS alert."
                : "Create an alert for your linked caregiver."}
            </p>

          </button>

        </div>

      </div>
      <SosModal
        isOpen={isSosModalOpen}
        onClose={() => setIsSosModalOpen(false)}
        onConfirm={async () => {
          const patient = auth?.currentUser;
          if (!patient) throw new Error("No authenticated patient is available.");
          if (!navigator.onLine) throw new Error("Connect to the internet to send an SOS alert.");
          await createOrActivateSosAlert(patient.uid, "patient");
        }}
      />
    </div>
  );
}
// ─── Brain Quest ──────────────────────────────────────────────────────────────
function BrainQuest({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const questions = [
    { q: "What day is it today?", options: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], answer: new Date().toLocaleDateString("en-US",{weekday:"long"}).split(",")[0] },
    { q: "Who is this person?", options: ["Your daughter Priya", "A nurse", "A neighbor", "A friend"], answer: "Your daughter Priya" },
    { q: "What did you have for breakfast?", options: ["Idli & Sambar", "Bread & Butter", "Oats", "Poha"], answer: "Idli & Sambar" },
  ];
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);

  const handleSelect = (opt: string) => {
    setSelected(opt);
    setShowResult(true);
    setTimeout(() => {
      if (step < questions.length - 1) {
        setStep(s => s + 1);
        setSelected(null);
        setShowResult(false);
      } else {
        setDone(true);
      }
    }, 1200);
  };

  if (done) return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6 animate-fade-in">
        <div className="text-8xl animate-bounce-gentle"><Visual id="trophy" /></div>
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-[#37474F]">Wonderful!</h2>
          <p className="text-[#78909C] text-lg mt-2">You completed today's Brain Quest!</p>
          <div className="flex justify-center gap-2 mt-4">
            {[1,2,3].map(s => <span key={s} className="text-4xl animate-grow"><Visual id="star" /></span>)}
          </div>
          <div className="bg-[#E8F5E9] rounded-2xl px-6 py-3 mt-4">
            <p className="text-[#43A047] font-bold text-lg">+30 Stars Earned!</p>
          </div>
        </div>
        <button onClick={onBack} className="w-full py-5 bg-[#2E7D73] text-white text-xl font-bold rounded-2xl shadow-md">Back to Home</button>
      </div>
    </div>
  );

  const q = questions[step];
  return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="bg-gradient-to-br from-[#7E57C2] to-[#512DA8] px-5 pt-2 pb-6 rounded-b-[32px]">
        <div className="flex items-center gap-3 mb-4">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Daily Brain Quest</h2>
            <p className="text-purple-200 text-sm">Question {step+1} of {questions.length}</p>
          </div>
        </div>
        <div className="bg-white/20 rounded-full h-2.5">
          <div className="bg-white rounded-full h-2.5 transition-all duration-500" style={{width: `${((step)/questions.length)*100}%`}} />
        </div>
      </div>

      <div className="flex-1 px-5 pt-6 flex flex-col gap-5 animate-fade-in">
        {step === 1 && (
          <div className="w-28 h-28 rounded-3xl bg-[#D9F4F1] mx-auto flex items-center justify-center shadow-md">
            <span className="text-7xl"><Visual id="child" /></span>
          </div>
        )}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <p className="text-[#37474F] text-2xl font-extrabold text-center leading-snug">{q.q}</p>
        </div>
        <div className="flex flex-col gap-3">
          {q.options.map(opt => (
            <button
              key={opt}
              onClick={() => !showResult && handleSelect(opt)}
              className={`w-full py-5 px-6 rounded-2xl text-lg font-bold transition-all text-left border-2 ${
                showResult && opt === q.answer ? "bg-[#E8F5E9] border-[#43A047] text-[#43A047]" :
                showResult && opt === selected && opt !== q.answer ? "bg-[#FFEBEE] border-[#E53935] text-[#E53935]" :
                "bg-white border-gray-100 text-[#37474F] active:scale-95"
              }`}
            >
              {showResult && opt === q.answer ? <Visual id="check" /> : showResult && opt === selected ? <Visual id="close" /> : null}{opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Memory Match ─────────────────────────────────────────────────────────────

const MEMORY_PHOTOGRAPHS = [
  "blossom",
  "butterfly",
  "rainbow",
  "dog",
  "house-exterior",
  "cup",
  "instruments",
  "sunflower",
];

function MemoryMatch({ onBack }: { onBack: () => void }) {
  const [level, setLevel] = useState<MemoryMatchLevel>(() =>
    getDailyAdaptiveLevel()
  );

  const numPairs = PAIRS_PER_LEVEL[level];

  const generateCards = (lvl: MemoryMatchLevel) => {
    const pairsCount = PAIRS_PER_LEVEL[lvl];

    const selectedPhotos = MEMORY_PHOTOGRAPHS.slice(
      0,
      pairsCount
    );

    const pairs = [
      ...selectedPhotos,
      ...selectedPhotos,
    ];

    return pairs
      .sort(() => Math.random() - 0.5)
      .map((emoji, index) => ({
        id: index,
        emoji,
        flipped: false,
        matched: false,
      }));
  };

  const [cards, setCards] = useState(() =>
    generateCards(level)
  );

  const [first, setFirst] =
    useState<number | null>(null);

  const [locked, setLocked] = useState(false);

  const [moves, setMoves] = useState(0);

  const [incorrectAttempts, setIncorrectAttempts] =
    useState(0);

  const [hesitationCount, setHesitationCount] =
    useState(0);

  const [adaptiveResult, setAdaptiveResult] =
    useState<AdaptiveResult | null>(null);

  const startTimeRef = useRef(Date.now());

  const hesitationStartRef =
    useRef<number | null>(null);

  const resultSaved = useRef(false);

  const matched = cards.filter(
    (card) => card.matched
  ).length;

  const allMatched =
    matched === cards.length;

  useEffect(() => {
    hesitationStartRef.current = Date.now();
  }, [level]);

  const flip = (id: number) => {
    if (
      locked ||
      cards[id].flipped ||
      cards[id].matched
    ) {
      return;
    }

    if (hesitationStartRef.current !== null) {
      const hesitationSeconds =
        (Date.now() -
          hesitationStartRef.current) /
        1000;

      if (hesitationSeconds >= 5) {
        setHesitationCount(
          (count) => count + 1
        );
      }
    }

    hesitationStartRef.current = Date.now();

    const next = cards.map((card, index) =>
      index === id
        ? {
            ...card,
            flipped: true,
          }
        : card
    );

    setCards(next);

    if (first === null) {
      setFirst(id);
      return;
    }

    setMoves(
      (moves) => moves + 1
    );

    setLocked(true);

    setTimeout(() => {
      setCards((previous) => {
        const isMatch =
          previous[first].emoji ===
          previous[id].emoji;

        if (!isMatch) {
          setIncorrectAttempts(
            (attempts) =>
              attempts + 1
          );
        }

        return previous.map(
          (card, index) =>
            index === first ||
            index === id
              ? {
                  ...card,
                  matched: isMatch,
                  flipped: isMatch,
                }
              : card
        );
      });

      setFirst(null);
      setLocked(false);

      hesitationStartRef.current =
        Date.now();
    }, 900);
  };

  // ─── Evaluate completed round ─────────────────────────────────────────────

  useEffect(() => {
    if (
      !allMatched ||
      resultSaved.current
    ) {
      return;
    }

    const user = auth?.currentUser;

    if (!user) {
      console.error(
        "No authenticated patient found."
      );
      return;
    }

    resultSaved.current = true;

    const now = Date.now();

    const completionTimeMs =
      startTimeRef.current > 0
        ? now - startTimeRef.current
        : 8000;

    const completionTimeSeconds =
      Math.max(
        1,
        Math.round(
          completionTimeMs / 1000
        )
      );

    const averageResponseTime =
      moves > 0
        ? Number(
            (
              completionTimeSeconds /
              moves
            ).toFixed(1)
          )
        : 2.0;

    const accuracy = Math.min(
      100,
      Math.max(
        10,
        Math.round(
          (numPairs /
            Math.max(moves, 1)) *
            100
        )
      )
    );

    const evaluation =
      evaluateMemoryMatchPerformance({
        currentLevel: level,
        moves,
        pairsCount: numPairs,
        incorrectAttempts,
        accuracy,
        completionTimeSeconds,
        averageResponseTimeSeconds:
          averageResponseTime,
        hesitationCount,
      });

    setAdaptiveResult(
      evaluation
    );

    saveDailyAdaptiveLevel(
      evaluation.nextLevel
    );

    saveGameTelemetryWithSync({
      gameId: "memory-match",
      gameName: "Memory Match",
      cognitiveDomain: "Memory",

      difficultyLevel: level,

      score: 20,
      maxScore: 20,
      starsEarned: 20,

      moves,
      pairsCount: numPairs,

      accuracy,
      incorrectAttempts,

      hintsUsed: 0,
      hesitationCount,

      completionTimeSeconds,
      averageResponseTimeSeconds:
        averageResponseTime,

      nextDifficultyLevel:
        evaluation.nextLevel,

      completionStatus: "completed",

      clientSubmissionId:
        `mm_${user.uid}_${now}`,
    }).catch((error) => {
      console.error(
        "Failed to save adaptive Memory Match telemetry:",
        error
      );
    });
  }, [
    allMatched,
    moves,
    level,
    numPairs,
    incorrectAttempts,
    hesitationCount,
  ]);

  // ─── Start next adaptive round ────────────────────────────────────────────

  const startNextRound = () => {
    const nextLevel =
      adaptiveResult?.nextLevel ??
      level;

    setLevel(nextLevel);

    setCards(
      generateCards(nextLevel)
    );

    setFirst(null);
    setLocked(false);
    setMoves(0);
    setIncorrectAttempts(0);
    setHesitationCount(0);

    setAdaptiveResult(null);

    resultSaved.current = false;

    startTimeRef.current =
      Date.now();

    hesitationStartRef.current =
      Date.now();
  };

  return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">

      <div className="bg-gradient-to-br from-[#7E57C2] to-[#512DA8] px-5 pt-2 pb-5 rounded-b-[32px]">
        <div className="flex items-center gap-3 mb-3">
          <BackButton
            onBack={onBack}
            light
          />

          <div className="flex-1">
            <h2 className="text-white text-xl font-extrabold">
              Memory Match
            </h2>

            <p className="text-purple-100 text-xs mt-1">
              Difficulty Level: {level}
            </p>
          </div>

          <div className="bg-white/20 px-3 py-2 rounded-xl">
            <p className="text-white text-xs font-bold">
              Level {level}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="flex-1 bg-white/20 rounded-2xl py-3 text-center">
            <p className="text-purple-100 text-xs">
              Difficulty
            </p>

            <p className="text-white text-2xl font-extrabold">
              {level}
            </p>
          </div>

          <div className="flex-1 bg-white/20 rounded-2xl py-3 text-center">
            <p className="text-purple-100 text-xs">
              Pairs Found
            </p>

            <p className="text-white text-2xl font-extrabold">
              {matched / 2}/{numPairs}
            </p>
          </div>

          <div className="flex-1 bg-white/20 rounded-2xl py-3 text-center">
            <p className="text-purple-100 text-xs">
              Moves
            </p>

            <p className="text-white text-2xl font-extrabold">
              {moves}
            </p>
          </div>
        </div>
      </div>

      {allMatched ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 gap-5 overflow-y-auto">
          <span className="text-7xl animate-bounce-gentle">
            <Visual id="party" />
          </span>

          <h2 className="text-3xl font-extrabold text-[#37474F]">
            Great job!
          </h2>

          <p className="text-[#78909C] text-lg text-center">
            You matched all {numPairs} pairs
            in {moves} moves!
          </p>

          <div className="bg-[#E8F5E9] rounded-2xl px-6 py-3">
            <p className="text-[#43A047] font-bold text-lg">
              +20 Stars Earned! <Visual id="star" />
            </p>
          </div>

          {adaptiveResult && (
            <div className="w-full bg-[#EDE7F6] rounded-2xl p-5 text-center">
              <p className="text-[#512DA8] font-extrabold text-lg">
                {adaptiveResult.feedbackMessage}
              </p>

              <p className="text-[#78909C] text-sm mt-2">
                {adaptiveResult.supportiveNote}
              </p>

              <div className="mt-3">
                <span className="text-[#512DA8] font-bold">
                  Performance Score:{" "}
                  {adaptiveResult.normalizedScore}/100
                </span>
              </div>
            </div>
          )}

          <button
            onClick={startNextRound}
            className="w-full py-5 bg-[#7E57C2] text-white text-xl font-bold rounded-2xl"
          >
            Play Next Round
          </button>

          <button
            onClick={onBack}
            className="w-full py-4 bg-white border-2 border-[#D9F4F1] text-[#512DA8] text-lg font-bold rounded-2xl"
          >
            Back to Home
          </button>
        </div>
      ) : (
        <div className="flex-1 px-4 pt-5 grid grid-cols-4 gap-3 content-start overflow-y-auto">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() =>
                flip(card.id)
              }
              className={`ms-memory-card aspect-square rounded-2xl flex items-center justify-center text-3xl font-bold transition-all duration-300 shadow-sm ${
                card.flipped ||
                card.matched
                  ? card.matched
                    ? "bg-[#E8F5E9] scale-95"
                    : "bg-[#EDE7F6]"
                  : "bg-white border-2 border-[#D9F4F1] active:scale-95"
              }`}
            >
              {card.flipped ||
              card.matched ? (
                <Visual id={card.emoji} label={card.emoji.replaceAll("-", " ")} />
              ) : (
                <span className="text-[#D9F4F1] text-2xl">
                  ?
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
// ─── Memory Garden ────────────────────────────────────────────────────────────
interface MemoryPlant {
  emoji: string;
  name: string;
  memory: string;
  stage: number;
}

function readMemoryPlants(value: unknown): MemoryPlant[] {
  return Array.isArray(value) ? value.filter((item) =>
    item && typeof item.name === "string" && typeof item.memory === "string" &&
    typeof item.emoji === "string" && typeof item.stage === "number"
  ) : [];
}

function MemoryGarden({ onBack }: { onBack: () => void }) {
  const uid = auth?.currentUser?.uid;
  const key = "mindsathi:practice-garden";
  const [plants, setPlants] = useState<MemoryPlant[]>(() => {
    if (uid) return [];
    try {
      return readMemoryPlants(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {
      return [];
    }
  });
  const [selectedName, setSelectedName] = useState("");
  const [adding, setAdding] = useState(false);
  const [ready, setReady] = useState(!uid);
  const [error, setError] = useState("");
  const selected = plants.find((plant) => plant.name === selectedName);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, "patients", uid, "garden", "plants"), (snapshot) => {
      setPlants(readMemoryPlants(snapshot.data()?.plants));
      setReady(true);
    }, () => setError("Could not load your saved garden."));
  }, [uid]);

  function save(next: MemoryPlant[]) {
    setPlants(next);
    setError("");
    const message = "Could not save changes to your garden.";
    if (uid) {
      void setDoc(doc(db, "patients", uid, "garden", "plants"), {
        plants: next,
        dateKey: getReminderDate(),
        updatedAt: serverTimestamp(),
      }, { merge: true }).catch(() => setError(message));
    } else {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        setError(message);
      }
    }
  }

  function addPlant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("plant") ?? "").trim();
    const memory = String(form.get("memory") ?? "").trim();
    if (!name || !memory) return;
    if (plants.some((plant) => plant.name.toLowerCase() === name.toLowerCase())) {
      setError("There is already a plant with this name.");
      return;
    }
    save([...plants, { name, memory, emoji: "seedling", stage: 1 }]);
    setAdding(false);
  }

  return (
    <div className="h-full overflow-y-auto bg-[#eef3ed]">
      <header className="ms-patient-header flex items-center gap-3 px-5 py-5 text-white">
        <BackButton onBack={onBack} light />
        <div><h2 className="text-2xl font-extrabold">Memory Garden</h2><p>Save a memory with each plant.</p></div>
      </header>
      <div className="p-5">
        {error && <p role="alert" className="mb-3 text-rose-800">{error}</p>}
        {selected ? (
          <section className="ms-glass max-w-xl rounded-3xl p-5">
            <button type="button" onClick={() => setSelectedName("")} className="mb-4 underline">Back to Garden</button>
            <h3 className="text-xl font-bold"><Visual id={gardenVisual(selected.emoji)} /> {selected.name}</h3>
            <p className="my-3 whitespace-pre-wrap break-words">{selected.memory}</p>
            <button type="button" className="ms-action" disabled={selected.stage >= 3} onClick={() => save(plants.map((plant) =>
              plant.name === selectedName ? { ...plant, stage: plant.stage + 1 } : plant
            ))}>{selected.stage >= 3 ? "Fully grown" : "Water Plant"}</button>
          </section>
        ) : adding ? (
          <form onSubmit={addPlant} className="ms-glass max-w-xl rounded-3xl grid gap-3 p-5">
            <label htmlFor="plant-name" className="font-bold">Plant name</label>
            <input id="plant-name" name="plant" required maxLength={60} className="rounded-lg border border-slate-300 bg-white p-2" />
            <label htmlFor="plant-memory" className="font-bold">Memory</label>
            <textarea id="plant-memory" name="memory" required maxLength={500} rows={3} className="rounded-lg border border-slate-300 bg-white p-2" />
            <div className="flex gap-3">
              <button className="ms-action" type="submit">Save Plant</button>
              <button className="px-3 underline" type="button" onClick={() => { setAdding(false); setError(""); }}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="ms-games-grid">
            {plants.map((plant) => <button key={plant.name} type="button" onClick={() => setSelectedName(plant.name)}
              className="ms-glass ms-game-card rounded-2xl p-4 text-left">
              <span className="text-2xl" aria-hidden="true"><Visual id={gardenVisual(plant.emoji)} /></span>
              <span className="block break-words font-bold">{plant.name}</span>
              <span className="text-sm">Growth {plant.stage} of 3</span>
            </button>)}
            <button type="button" className="ms-action" disabled={!ready} onClick={() => setAdding(true)}>Add Plant</button>
          </div>
        )}
      </div>
    </div>
  );
}


// ─── Reminders ────────────────────────────────────────────────────────────────
const REMINDERS = [
  { time: "Morning", label: "Take a short walk", icon: "walking", color: "#43A047" },
  { time: "Midday", label: "Take a water break", icon: "water-drop", color: "#3179A8" },
  { time: "Afternoon", label: "Call someone you know", icon: "telephone", color: "#2E7D73" },
  { time: "Evening", label: "Try a memory game", icon: "brain", color: "#7E57C2" },
];

function Reminders({ onBack }: { onBack: () => void }) {
  const today = getReminderDate();
  const userId = auth?.currentUser?.uid;
  const storageKey = `mindsathi:practice-reminders:${today}`;
  const blank = () => REMINDERS.map(() => false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<boolean[]>(() => {
    if (userId) return blank();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (Array.isArray(saved)) return REMINDERS.map((_, index) => saved[index] === true);
    } catch {
      // The checklist still works for this visit.
    }
    return blank();
  });
  const [accountReminders, setAccountReminders] = useState<ReminderItem[]>([]);
  const [ready, setReady] = useState(!userId);

  useEffect(() => {
    if (!userId) return;
    return onSnapshot(doc(db, "patients", userId, "reminders", "today"), (snapshot) => {
      setAccountReminders(applyPendingReminders(userId, today, readReminderSchedule(snapshot.data(), today)));
      setReady(true);
    }, () => {
      setError("Could not load your saved reminders.");
    });
  }, [today, userId]);

  function toggleReminder(index: number) {
    setError("");
    if (!userId) {
      const next = done.map((value, item) => item === index ? !value : value);
      setDone(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        setError("This browser could not save the checklist for your next visit.");
      }
      return;
    }
    const selected = accountReminders[index];
    const completed = !selected.isCompleted;
    const next = accountReminders.map((item, itemIndex) =>
      itemIndex === index ? { ...item, isCompleted: completed } : item);
    setAccountReminders(next);
    void queuePatientReminder(userId, today, selected.id, completed).catch(() => {
      setError("Could not sync the reminder update. Check your connection and try again.");
    });
  }

  const reminders = userId ? accountReminders.map((item) => ({
    label: item.title,
    time: item.time,
    icon: item.category === "Medicine" ? "medicine" : item.category === "Water" ? "water-drop" : "calendar",
    color: "#3179A8",
    done: item.isCompleted,
  })) : REMINDERS.map((item, index) => ({ ...item, done: done[index] }));

  return (
    <div className="h-full flex flex-col bg-[#FFFDF1]">
      <div className="ms-patient-header px-5 pt-3 pb-5 rounded-b-[32px] shadow-md">
        <div className="flex items-center gap-3">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Reminders</h2>
            <p className="text-[#EAF5E8] text-sm">Today's schedule</p>
          </div>
        </div>
      </div>
      <div className="flex-1 px-5 pt-5 overflow-y-auto flex flex-col gap-3 pb-6">
        {error && <p role="alert" className="text-rose-800">{error}</p>}
        {ready && reminders.length === 0 && <p>No reminders are available for today.</p>}
        {reminders.map((r, i) => (
          <div key={i} className={`bg-white rounded-3xl px-5 py-4 shadow-sm border-2 flex items-center gap-4 transition-all ${r.done ? "opacity-60 border-gray-100" : "border-[#FEF3C7]"}`}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm" style={{background: r.done ? "#F5F5F5" : r.color + "22"}}>
              <span className="text-2xl"><Visual id={r.icon} /></span>
            </div>
            <div className="flex-1">
              <p className={`font-bold text-base ${r.done ? "line-through text-[#667066]" : "text-[#182019]"}`}>{r.label}</p>
              <p className="text-[#4F5A50] text-sm">{r.time}</p>
            </div>
            <button
              onClick={() => toggleReminder(i)}
              aria-label={r.label}
              aria-pressed={r.done}
              disabled={!ready}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${r.done ? "bg-[#2F7D32] border-[#2F7D32]" : "border-gray-200 bg-white"}`}
            >
              {r.done && <span className="text-white text-lg">✓</span>}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Voice Assistant ──────────────────────────────────────────────────────────
function VoiceAssistant({ onBack }: { onBack: () => void }) {
const [listening, setListening] = useState(false);
const [response, setResponse] = useState<string | null>(null);
const [transcript, setTranscript] = useState("");
const [thinking, setThinking] = useState(false);
const stopSpeaking = () => {
  window.speechSynthesis.cancel();
};

const getWeather = async (city: string) => {
  const cached = getCachedWeather(city);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const geoResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      { signal: controller.signal }
    );

    const geoData = await geoResponse.json();

    if (!geoData.results?.length) {
      return `I couldn't find weather information for ${city}.`;
    }

    const location = geoData.results[0];

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`,
      { signal: controller.signal }
    );

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    const weatherSummary = `The current weather in ${location.name} is ${current.temperature_2m}°C. It feels like ${current.apparent_temperature}°C, with ${current.relative_humidity_2m}% humidity and wind speed of ${current.wind_speed_10m} km/h.`;
    setCachedWeather(city, weatherSummary);
    return weatherSummary;
  } catch {
    return `Unable to fetch current weather for ${city}. Please try again later.`;
  } finally {
    window.clearTimeout(timeoutId);
  }
};

const startVoice = () => {
  const SpeechRecognition =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setResponse("Voice recognition is not supported in this browser.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.continuous = false;

  recognition.onstart = () => {
    setListening(true);
    setResponse(null);
    setTranscript("");
  };

  recognition.onresult = (event: any) => {
    const text = event.results[0][0].transcript;

    setTranscript(text);
    setListening(false);

    setResponse("Your voice was heard. AI assistance will be connected later.");
  };

  recognition.onerror = (event: any) => {
    console.error("Speech error:", event.error);
    setListening(false);
    setResponse("I couldn't hear you. Please try again.");
  };

  recognition.onend = () => {
    setListening(false);
  };

  recognition.start();
};

const toggleListen = () => {
  if (listening) return;
  startVoice();
};

  const suggestions = ["What time is it?", "What's next?", "Call Priya", "What day is it?"];

  return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="bg-gradient-to-br from-[#2E7D73] to-[#1A5C54] px-5 pt-2 pb-5 rounded-b-[32px]">
        <div className="flex items-center gap-3">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Voice Helper</h2>
            <p className="text-[#D9F4F1] text-sm">Ask me anything, Ravi!</p>
          </div>
        </div>
      </div>
      <div className="flex-1 px-5 pt-8 flex flex-col items-center gap-6 overflow-y-auto pb-6">
        <div className="relative flex items-center justify-center mt-4">
          {listening && <div className="absolute w-40 h-40 rounded-full bg-[#2E7D73]/20 animate-ping" />}
          {listening && <div className="absolute w-52 h-52 rounded-full bg-[#2E7D73]/10 animate-ping" style={{animationDelay:"0.3s"}} />}
          <button
            onClick={toggleListen}
            className={`w-36 h-36 rounded-full flex items-center justify-center shadow-2xl transition-all z-10 ${listening ? "bg-[#E53935] scale-110" : "bg-[#2E7D73]"}`}
          >
            <span className="text-6xl"><Visual id={listening ? "red-circle" : "microphone"} /></span>
          </button>
        </div>
        <p className="text-[#37474F] text-xl font-bold text-center">
          {listening ? "Listening... speak now!" : "Tap to speak"}
        </p>
        {response && (
          <div className="w-full bg-[#D9F4F1] border border-[#2E7D73]/20 rounded-3xl p-5 animate-fade-in">
            <p className="text-[#78909C] text-xs font-semibold mb-2">MemoryNest says:</p>
            <p className="text-[#37474F] text-lg font-medium leading-relaxed">"{response}"</p>
          </div>
        )}
        {response && (
  <button
    type="button"
    onClick={stopSpeaking}
    className="w-full rounded-2xl bg-[#E53935] px-5 py-3 text-white font-bold shadow-sm"
  >
    <Visual id="muted" /> Stop Speaking
  </button>
)}
        <div className="w-full">
          <p className="text-[#4F5A50] text-sm font-semibold mb-3">Try asking:</p>
          <div className="flex flex-col gap-2">
            {suggestions.map(s => (
              <button
                type="button"
                key={s}
                onClick={() => {
                  setTranscript(s);
                  setResponse("AI assistance will be connected later.");
                }}
                className="bg-white rounded-2xl px-5 py-4 text-[#182019] font-semibold text-base text-left shadow-sm border border-gray-100 active:scale-95 transition-transform cursor-pointer"
              >
                <Visual id="brain" /> {s}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="w-full py-5 bg-[#E53935] text-white text-xl font-extrabold rounded-2xl shadow-lg flex items-center justify-center gap-3 cursor-pointer active:scale-95 transition-transform"
        >
          <span className="text-2xl"><Visual id="emergency" /></span> Emergency SOS
        </button>
      </div>
    </div>
  );
}

// ─── Patient Profile ──────────────────────────────────────────────────────────
function PatientProfile({ onBack, onSignOut }: { onBack: () => void; onSignOut?: () => void }) {
  const [notifications, setNotifications] = useState(true);
  const [voiceReminders, setVoiceReminders] = useState(false);

  const Toggle = ({
    value,
    onChange,
    label,
  }: {
    value: boolean;
    onChange: () => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={`Toggle ${label}`}
      onClick={onChange}
      className="min-w-[44px] min-h-[44px] p-1 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
    >
      <div
        className={`w-11 h-6 rounded-full relative transition-colors duration-200 ${
          value ? "bg-[#2F7D32]" : "bg-slate-300"
        }`}
      >
        <div
          className={`absolute top-[2px] w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
            value ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </div>
    </button>
  );

  return (
    <div className="h-full flex flex-col bg-[#FFFDF1] overflow-y-auto">

      {/* Profile Header */}
      <div className="ms-patient-header ms-patient-header--profile px-5 pt-3 pb-5 rounded-b-[28px] shadow-sm">
        <div className="flex items-center gap-3">
          <BackButton onBack={onBack} light />
          <h2 className="text-white text-[21px] font-bold tracking-tight leading-none">
            My Profile
          </h2>
        </div>

        <div className="flex flex-col items-center mt-3">
          <div className="w-16 h-16 rounded-full bg-white/20 border border-white/35 flex items-center justify-center shadow-sm">
            <span className="text-3xl"><Visual id="user" /></span>
          </div>

          <h3 className="text-white text-[26px] font-bold mt-2 tracking-tight leading-tight">
            {auth?.currentUser?.displayName || "MindSathi account"}
          </h3>

          <p className="text-[#EAF5E8]/90 text-[15px] font-medium mt-0.5">
            {auth?.currentUser?.email}
          </p>
        </div>
      </div>

      <div className="px-5 pt-4 flex flex-col gap-3.5 pb-6">

        {/* Settings */}
        <div className="ms-glass rounded-2xl p-4 shadow-sm border border-slate-200/70">
          <h4 className="text-[#182019] text-[19px] font-semibold mb-1.5 flex items-center gap-2">
            <span><Visual id="settings" /></span>
            <span>Settings</span>
          </h4>

          <div className="flex items-center justify-between py-2.5 border-b border-gray-100">
            <span className="text-[#182019] text-[15px] font-medium leading-relaxed">
              Notifications
            </span>
            <Toggle
              label="Notifications"
              value={notifications}
              onChange={() => setNotifications(v => !v)}
            />
          </div>

          <div className="flex items-center justify-between py-2.5">
            <span className="text-[#182019] text-[15px] font-medium leading-relaxed">
              Voice Reminders
            </span>
            <Toggle
              label="Voice Reminders"
              value={voiceReminders}
              onChange={() => setVoiceReminders(v => !v)}
            />
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[48px] py-3 bg-rose-50 border border-rose-200 text-rose-700 text-[15px] font-bold rounded-2xl hover:bg-rose-100 transition active:scale-95 cursor-pointer shadow-xs flex items-center justify-center gap-2"
        >
          <span><Visual id="logout" /></span>
          <span>Logout</span>
        </button>

        <p className="text-center text-[#667066] text-[13px] font-medium tracking-wide mt-0.5">
          MindSathi
        </p>

      </div>
    </div>
  );
}

// ─── Picture Recall ──────────────────────────────────────────────────────────
const PR_QUESTIONS = [
  { q: "Was there a bird in the picture?",    type: "yesno" as const, answer: "YES" },
  { q: "Was there a bench in the picture?",   type: "yesno" as const, answer: "YES" },
  { q: "Was there a watering can?",           type: "yesno" as const, answer: "YES" },
  { q: "What color was the ball?",            type: "choice" as const, answer: "Red",   choices: ["Red","Blue","Yellow","Green"] },
  { q: "Was there a flower?",                 type: "yesno" as const, answer: "YES" },
];

function PictureRecallScene() {
  return <img className="ms-recall-photo" src="/imagery/picture-recall.webp" alt="A garden with a pink flower, orange bird, bench, blue watering can, and red ball" />;
}

function PictureRecall({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<"intro"|"remember"|"recall"|"result">("intro");
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const resultSaved = useRef(false);
  useEffect(() => {
  if (phase !== "result" || resultSaved.current) return;

  const user = auth?.currentUser;

  if (!user) {
    console.error("No authenticated patient found.");
    return;
  }

  resultSaved.current = true;

  addDoc(
    collection(db, "patients", user.uid, "gameResults"),
    {
      gameName: "Picture Recall",
      score,
      starsEarned: score === 5 ? 20 : score >= 3 ? 10 : 5,
      completedAt: serverTimestamp(),
    }
  ).catch((error) => {
    console.error("Failed to save Picture Recall result:", error);
    resultSaved.current = false;
  });
}, [phase, score]);
  const [selected, setSelected] = useState<string|null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [timerPct, setTimerPct] = useState(100);

  // 10-second countdown on remember screen
  const startTimer = () => {
    let pct = 100;
    const interval = setInterval(() => {
      pct -= 10;
      setTimerPct(pct);
      if (pct <= 0) clearInterval(interval);
    }, 1000);
  };

  const handleReady = () => setPhase("recall");

  const handleAnswer = (ans: string) => {
    if (showFeedback) return;
    setSelected(ans);
    setShowFeedback(true);
    const correct = ans === PR_QUESTIONS[qIndex].answer;
    if (correct) setScore(s => s + 1);
    setTimeout(() => {
      setShowFeedback(false);
      setSelected(null);
      if (qIndex < PR_QUESTIONS.length - 1) {
        setQIndex(i => i + 1);
      } else {
        setPhase("result");
      }
    }, 900);
  };

  const restart = () => {
    resultSaved.current = false;
    setPhase("intro");
    setQIndex(0);
    setScore(0);
    setSelected(null);
    setShowFeedback(false);
    setTimerPct(100);
  };

  const q = PR_QUESTIONS[qIndex];

  // ── Intro ──
  if (phase === "intro") return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="bg-gradient-to-br from-[#F57C00] to-[#E65100] px-5 pt-2 pb-5 rounded-b-[32px]">
        <div className="flex items-center gap-3">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Picture Recall</h2>
            <p className="text-orange-100 text-sm">Look, remember, and recall</p>
          </div>
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-7 animate-fade-in">
        <div className="w-full bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
          <PictureRecallScene />
        </div>
        <div className="text-center">
          <p className="text-[#37474F] text-xl font-bold leading-snug">Look carefully and</p>
          <p className="text-[#37474F] text-xl font-bold leading-snug">remember the picture.</p>
          <p className="text-[#78909C] text-base mt-2">You will be asked questions about it.</p>
        </div>
        <button
          onClick={() => { setPhase("remember"); startTimer(); }}
          className="w-full py-5 bg-gradient-to-r from-[#F57C00] to-[#E65100] text-white text-xl font-extrabold rounded-2xl shadow-md active:scale-95 transition-transform"
        >
          Start Game <Visual id="target" />
        </button>
      </div>
    </div>
  );

  // ── Remember ──
  if (phase === "remember") return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="bg-gradient-to-br from-[#F57C00] to-[#E65100] px-5 pt-2 pb-5 rounded-b-[32px]">
        <div className="flex items-center gap-3 mb-3">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Picture Recall</h2>
            <p className="text-orange-100 text-sm">Remember time</p>
          </div>
        </div>
        <div className="bg-white/25 rounded-full h-3 overflow-hidden">
          <div
            className="h-3 rounded-full bg-white transition-all duration-1000"
            style={{ width: `${timerPct}%` }}
          />
        </div>
        <p className="text-orange-100 text-xs mt-1.5 text-center">Take your time — no rush!</p>
      </div>
      <div className="flex-1 flex flex-col px-5 pt-5 gap-5 animate-fade-in overflow-y-auto pb-6">
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100">
          <PictureRecallScene />
        </div>
        <div className="bg-[#FFF3E0] border border-[#F57C00]/20 rounded-3xl px-5 py-4 text-center">
          <p className="text-[#37474F] text-lg font-bold leading-snug">Look carefully and remember</p>
          <p className="text-[#37474F] text-lg font-bold leading-snug">what you see.</p>
        </div>
        <button
          onClick={handleReady}
          className="w-full py-5 bg-gradient-to-r from-[#F57C00] to-[#E65100] text-white text-xl font-extrabold rounded-2xl shadow-md active:scale-95 transition-transform"
        >
          I'm Ready <Visual id="check" />
        </button>
      </div>
    </div>
  );

  // ── Recall ──
  if (phase === "recall") return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="bg-gradient-to-br from-[#F57C00] to-[#E65100] px-5 pt-2 pb-5 rounded-b-[32px]">
        <div className="flex items-center gap-3 mb-3">
          <BackButton onBack={() => { restart(); onBack(); }} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Picture Recall</h2>
            <p className="text-orange-100 text-sm">Question {qIndex + 1} of {PR_QUESTIONS.length}</p>
          </div>
        </div>
        <div className="bg-white/25 rounded-full h-2.5">
          <div
            className="h-2.5 rounded-full bg-white transition-all duration-300"
            style={{ width: `${((qIndex) / PR_QUESTIONS.length) * 100}%` }}
          />
        </div>
      </div>
      <div className="flex-1 flex flex-col px-5 pt-6 gap-5 animate-fade-in">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex-1 flex flex-col items-center justify-center gap-2">
          <span className="text-5xl mb-1"><Visual id="picture-frame" /></span>
          <p className="text-[#37474F] text-2xl font-extrabold text-center leading-snug">{q.q}</p>
        </div>
        <div className={`flex ${q.type === "choice" ? "flex-col" : "flex-row"} gap-3 pb-6`}>
          {q.type === "yesno" ? (
            <>
              {["YES","NO"].map(opt => (
                <button
                  key={opt}
                  onClick={() => handleAnswer(opt)}
                  className={`flex-1 py-6 rounded-2xl text-2xl font-extrabold transition-all border-2 ${
                    showFeedback && opt === q.answer
                      ? "bg-[#E8F5E9] border-[#43A047] text-[#43A047]"
                      : showFeedback && opt === selected && opt !== q.answer
                      ? "bg-[#FFEBEE] border-[#E53935] text-[#E53935]"
                      : opt === "YES"
                      ? "bg-[#E8F5E9] border-[#43A047]/30 text-[#43A047] active:scale-95"
                      : "bg-[#FFEBEE] border-[#E53935]/30 text-[#E53935] active:scale-95"
                  }`}
                >
                  {showFeedback && opt === q.answer ? <Visual id="check" /> : showFeedback && opt === selected ? <Visual id="close" /> : null}
                  {opt === "YES" ? "Yes" : "No"}
                </button>
              ))}
            </>
          ) : (
            (q as typeof PR_QUESTIONS[3]).choices!.map(opt => (
              <button
                key={opt}
                onClick={() => handleAnswer(opt)}
                className={`w-full py-5 rounded-2xl text-xl font-extrabold transition-all border-2 text-left px-6 ${
                  showFeedback && opt === q.answer
                    ? "bg-[#E8F5E9] border-[#43A047] text-[#43A047]"
                    : showFeedback && opt === selected && opt !== q.answer
                    ? "bg-[#FFEBEE] border-[#E53935] text-[#E53935]"
                    : "bg-white border-gray-100 text-[#37474F] active:scale-95"
                }`}
              >
                {showFeedback && opt === q.answer ? <Visual id="check" /> : showFeedback && opt === selected ? <Visual id="close" /> : null}{opt}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );

  // ── Result ──
  return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6 animate-fade-in">
        <div className="text-8xl animate-bounce-gentle"><Visual id="star" /></div>
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-[#37474F]">Well Done!</h2>
          <div className="mt-4 bg-white rounded-3xl px-8 py-5 shadow-sm border border-gray-100 inline-block">
            <p className="text-6xl font-extrabold text-[#F57C00]">{score} / {PR_QUESTIONS.length}</p>
          </div>
          <div className="flex justify-center gap-2 mt-4">
            {PR_QUESTIONS.map((_, i) => (
              <span key={i} className={`text-3xl ${i < score ? "text-[#F59E0B]" : "text-gray-200"}`}><Visual id="star" /></span>
            ))}
          </div>
          <p className="text-[#78909C] text-lg mt-4 leading-snug">
            {score >= 4 ? "Great job! Keep practicing your memory." : score >= 2 ? "Good effort! Try once more!" : "Let's try again — you can do it!"}
          </p>
        </div>
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={restart}
            className="w-full py-5 bg-gradient-to-r from-[#F57C00] to-[#E65100] text-white text-xl font-extrabold rounded-2xl shadow-md active:scale-95 transition-transform"
          >
            <Visual id="refresh" /> Play Again
          </button>
          <button
            onClick={onBack}
            className="w-full py-5 bg-white border-2 border-gray-100 text-[#37474F] text-xl font-bold rounded-2xl shadow-sm active:scale-95 transition-transform"
          >
            Back to Games
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Familiar Place ───────────────────────────────────────────────────────────
const FP_ROUNDS: Array<{ place: string; options: string[] }> = [
  { place: "Living Room", options: ["Living Room","Bedroom","Kitchen","Bathroom"] },
  { place: "Kitchen",     options: ["Bedroom","Garden","Kitchen","Living Room"]   },
  { place: "Bedroom",     options: ["Kitchen","Bathroom","Bedroom","Garden"]      },
  { place: "Garden",      options: ["Garden","Living Room","Kitchen","Bedroom"]   },
  { place: "Bathroom",    options: ["Kitchen","Bedroom","Bathroom","Living Room"] },
];

const placePhotos: Record<string, { id: string; label: string }> = {
  "Living Room": { id: "living-room", label: "A sofa, television, and coffee table" },
  Kitchen: { id: "kitchen", label: "A stove, cupboards, and a kitchen counter" },
  Bedroom: { id: "bedroom", label: "A bed, a bedside lamp, and a window" },
  Garden: { id: "garden", label: "Flowers, a path, and an outdoor bench" },
  Bathroom: { id: "bathroom", label: "A bathtub, sink, and tiled walls" },
};

function FamiliarPlace({ onBack }: { onBack: () => void }) {
  const accentBg  = "bg-gradient-to-br from-[#1565C0] to-[#0D47A1]";
  const accentSub = "text-blue-100";

  const [phase, setPhase] = useState<"intro"|"play"|"result">("intro");
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const resultSaved = useRef(false);
  useEffect(() => {
  if (phase !== "result" || resultSaved.current) return;

  const user = auth?.currentUser;

  if (!user) {
    console.error("No authenticated patient found.");
    return;
  }

  resultSaved.current = true;

  addDoc(
    collection(db, "patients", user.uid, "gameResults"),
    {
      gameName: "Familiar Place",
      score,
      starsEarned: score === 5 ? 20 : score >= 3 ? 10 : 5,
      completedAt: serverTimestamp(),
    }
  ).catch((error) => {
    console.error("Failed to save Familiar Place result:", error);
    resultSaved.current = false;
  });
}, [phase, score]);
  const [selected, setSelected] = useState<string|null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const restart = () => {
    resultSaved.current = false;
    setPhase("intro");
    setRoundIdx(0);
    setScore(0);
    setSelected(null);
    setShowFeedback(false);
  };

  const handleAnswer = (ans: string) => {
    if (showFeedback) return;
    const correct = ans === FP_ROUNDS[roundIdx].place;
    setSelected(ans);
    setShowFeedback(true);
    if (correct) setScore(s => s + 1);
    setTimeout(() => {
      setShowFeedback(false);
      setSelected(null);
      if (roundIdx < FP_ROUNDS.length - 1) setRoundIdx(i => i + 1);
      else setPhase("result");
    }, 900);
  };

  const round = FP_ROUNDS[roundIdx];
  const photo = placePhotos[round.place];

  // ── Intro ──
  if (phase === "intro") return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className={`${accentBg} px-5 pt-2 pb-5 rounded-b-[32px]`}>
        <div className="flex items-center gap-3">
          <BackButton onBack={onBack} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Familiar Place</h2>
            <p className={`${accentSub} text-sm`}>Remember familiar places</p>
          </div>
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-7 animate-fade-in">
        <div className="w-full bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
          <Visual id="living-room" className="ms-room-photo" label={placePhotos["Living Room"].label} />
        </div>
        <div className="text-center">
          <p className="text-[#37474F] text-xl font-bold leading-snug">Look at each picture and</p>
          <p className="text-[#37474F] text-xl font-bold leading-snug">choose the correct place!</p>
          <p className="text-[#78909C] text-base mt-2">5 rounds • Take your time</p>
        </div>
        <button
          onClick={() => setPhase("play")}
          className={`w-full py-5 ${accentBg} text-white text-xl font-extrabold rounded-2xl shadow-md active:scale-95 transition-transform`}
        >
          Start Game <Visual id="living-room" />
        </button>
      </div>
    </div>
  );

  // ── Play ──
  if (phase === "play") return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className={`${accentBg} px-5 pt-2 pb-4 rounded-b-[32px]`}>
        <div className="flex items-center gap-3 mb-3">
          <BackButton onBack={() => { restart(); onBack(); }} light />
          <div>
            <h2 className="text-white text-xl font-extrabold">Familiar Place</h2>
            <p className={`${accentSub} text-sm`}>Round {roundIdx + 1} of {FP_ROUNDS.length}</p>
          </div>
        </div>
        <div className="bg-white/25 rounded-full h-2.5">
          <div
            className="h-2.5 rounded-full bg-white transition-all duration-300"
            style={{ width: `${(roundIdx / FP_ROUNDS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-6 flex flex-col gap-4 animate-fade-in">
        {/* Picture — stays visible during answer selection */}
        <div className="bg-white rounded-3xl p-3 shadow-sm border border-gray-100">
          <Visual id={photo.id} label={photo.label} className="ms-room-photo" />
        </div>

        {/* Question */}
        <p className="text-[#37474F] text-xl font-extrabold text-center">
          Which place is this?
        </p>

        {/* 2×2 answer grid */}
        <div className="grid grid-cols-2 gap-3">
          {round.options.map(opt => {
            const isCorrect = opt === round.place;
            const isSelected = opt === selected;
            let cls = "bg-white border-gray-100 text-[#37474F] active:scale-95";
            if (showFeedback && isCorrect)
              cls = "bg-[#E8F5E9] border-[#43A047] text-[#43A047]";
            else if (showFeedback && isSelected && !isCorrect)
              cls = "bg-[#FFEBEE] border-[#E53935] text-[#E53935]";
            return (
              <button
                key={opt}
                onClick={() => handleAnswer(opt)}
                className={`py-5 rounded-2xl text-lg font-extrabold transition-all border-2 text-center leading-tight px-3 ${cls}`}
              >
                {showFeedback && isCorrect ? <Visual id="check" /> : showFeedback && isSelected ? <Visual id="close" /> : null}
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ── Result ──
  return (
    <div className="h-full flex flex-col bg-[#F8FAFB]">
      <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6 animate-fade-in">
        <div className="text-8xl animate-bounce-gentle"><Visual id="star" /></div>
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-[#37474F]">Wonderful!</h2>
          <div className="mt-4 bg-white rounded-3xl px-8 py-5 shadow-sm border border-gray-100 inline-block">
            <p className="text-6xl font-extrabold text-[#1565C0]">{score} / {FP_ROUNDS.length}</p>
          </div>
          <div className="flex justify-center gap-2 mt-4">
            {FP_ROUNDS.map((_, i) => (
              <span key={i} className={`text-3xl ${i < score ? "text-[#F59E0B]" : "text-gray-200"}`}><Visual id="star" /></span>
            ))}
          </div>
          <p className="text-[#78909C] text-lg mt-4 leading-snug">
            {score >= 4
              ? "You remembered the places very well!"
              : score >= 2
              ? "Good effort! Try once more!"
              : "Let's try again — you can do it!"}
          </p>
        </div>
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={restart}
            className={`w-full py-5 ${accentBg} text-white text-xl font-extrabold rounded-2xl shadow-md active:scale-95 transition-transform`}
          >
            <Visual id="refresh" /> Play Again
          </button>
          <button
            onClick={onBack}
            className="w-full py-5 bg-white border-2 border-gray-100 text-[#37474F] text-xl font-bold rounded-2xl shadow-sm active:scale-95 transition-transform"
          >
            Back to Games
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────
export default function App({ practice = false, onExit, onSignOut }: {
  practice?: boolean;
  onExit?: () => void;
  onSignOut?: () => void;
}) {
  const home = practice ? "games" : "patient-home";
  const [screen, setScreen] = useState<Screen>(home);
  const online = useOnline();

  useEffect(() => {
    const uid = auth?.currentUser?.uid;
    if (uid && online) {
      void flushPatientReminders(uid).catch(() => {
        console.warn("Pending reminder updates could not be synced.");
      });
    }
  }, [online]);

  useEffect(() => {
    const patient = auth?.currentUser;
    if (!patient) return;

    return onSnapshot(
      collection(db, "patients", patient.uid, "gameResults"),
      { includeMetadataChanges: true },
      (gameSnapshot) => {
        if (!navigator.onLine || gameSnapshot.metadata.fromCache || gameSnapshot.metadata.hasPendingWrites) return;
        const gameHistory = gameSnapshot.docs.map((gameDoc) =>
          normalizeCognitiveGameResult(gameDoc.id, gameDoc.data())
        );
        void syncCanonicalCognitiveAIReport(patient.uid, gameHistory).catch(
          (error) => console.error("Patient cognitive report sync failed:", error)
        );
      },
      (error) => console.error("Patient game report listener failed:", error)
    );
  }, []);

  const nav = (s: Screen) => {
    if (practice && ["patient-home", "patient-profile"].includes(s)) return;
    setScreen(s);
  };

  const renderScreen = () => {
    switch(screen) {
      case "patient-home": return <PatientHome onNav={nav} />;
      case "brain-quest":     return <BrainQuest onBack={() => nav(home)} />;
      case "games":
  return <GamesLibrary onNav={nav} practice={practice} />;
      case "memory-match":
  return <MemoryMatch onBack={() => nav(home)} />;

case "focus-finder":
  return <FocusFinder onBack={() => nav(home)} />;

case "daily-life-recall":
  return <DailyLifeRecall onBack={() => nav(home)} />;

case "pattern-path":
  return <PatternPath onBack={() => nav(home)} />;

case "picture-recall":
  return <PictureRecall onBack={() => nav(home)} />;

case "familiar-place":
  return <FamiliarPlace onBack={() => nav(home)} />;
      case "memory-garden":   return <MemoryGarden onBack={() => nav(home)} />;
      case "reminders":       return <Reminders onBack={() => nav(home)} />;
      case "voice-assistant":
  return (
    <SaharaAiAssistant
      onNav={nav}
      offlineOnly={practice}
      onBack={() => nav(home)}
    />
  );
      case "patient-profile": return <PatientProfile onBack={() => nav(home)} onSignOut={onSignOut} />;
    }
  };

  return (
    <div className="ms-app-shell ms-patient-shell">
      <div
        className="ms-patient-device relative flex flex-col overflow-hidden"
      >
        {(practice || !online) && (
          <div className="ms-connection-bar">
            <span role="status">{practice ? "Offline practice · This device only" : "Offline · Account updates sync when you reconnect"}</span>
            {practice && <button type="button" onClick={onExit}>Exit practice</button>}
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          {renderScreen()}
        </div>
        {practice ? (
          <nav className="ms-bottom-nav ms-practice-nav" aria-label="Offline activities">
            <button type="button" onClick={() => nav("games")}>Games</button>
            <button type="button" onClick={() => nav("reminders")}>Reminders</button>
            <button type="button" onClick={() => nav("memory-garden")}>Garden</button>
            <button type="button" onClick={() => nav("voice-assistant")}>Sahara guide</button>
          </nav>
        ) : <BottomNav active={screen} onNav={nav} />}
      </div>
    </div>
  );
}
