import React, { useEffect, useMemo, useState } from "react";
import type { CognitiveAIReport } from "./services/aiCognitiveReport";
import { ACTIVE_SOS_ALERT_ID, createOrActivateSosAlert, resolveSosAlert } from "./services/safetyAlertService";
import {
  calculateCognitiveOverallScore,
  normalizeCognitiveGameResult,
} from "./services/aiCognitiveReport";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { readReminderSchedule, reminderScheduleData } from "./services/reminderSchedule";

import {
  ActiveTab,
  PatientProfile,
  ReminderItem,
  AlertItem,
  CognitiveProgress,
} from "./types";

import {
  INITIAL_PATIENT,
} from "./data/dementiaData";

import { HeaderBar } from "./components/HeaderBar";
import { MobileFrame } from "./components/MobileFrame";
import { MonitoringView } from "./components/MonitoringView";
import { RemindersView } from "./components/RemindersView";
import { MemoryProgressView } from "./components/MemoryProgressView";
import { AlertsSafetyView } from "./components/AlertsSafetyView";
import { LocationMonitoringView } from "./components/LocationMonitoringView";
import { PatientProfileView } from "./components/PatientProfileView";
import { SosModal } from "./components/SosModal";
import { AddReminderModal } from "./components/AddReminderModal";

import {
  Brain,
  ChevronRight,
  Clock,
  Pill,
  ShieldCheck,
  AlertTriangle,
  Trophy,
} from "lucide-react";

/* =========================================================
   CAREGIVER REMINDERS
   Only useful reminder information is kept here.
   Firebase stores the patient's completion state.
   ========================================================= */



/* =========================================================
   APP
   ========================================================= */

export function App({ onSignOut }: { onSignOut: () => void }) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("home");

  const [patient, setPatient] =
    useState<PatientProfile>(INITIAL_PATIENT);

 const [reminders, setReminders] = useState<ReminderItem[]>([]);

  const [alerts, setAlerts] =
    useState<AlertItem[]>([]);
  const [assignedPatientId, setAssignedPatientId] = useState<string | null>(null);
  const [connectionMessage, setConnectionMessage] = useState("Loading your linked patient…");
  const [actionError, setActionError] = useState("");

  const [cognitiveProgress, setCognitiveProgress] =
    useState<CognitiveProgress>({ overallScore: 0, improvementPercentage: 0, statusDescription: "No activity recorded yet", weeklyTrend: [], gameHistory: [] });
    const [aiReport, setAiReport] =
  useState<CognitiveAIReport | null>(null);

  const [isSosModalOpen, setIsSosModalOpen] = useState(false);

  const [isReminderModalOpen, setIsReminderModalOpen] =
    useState(false);

  const [editingReminder, setEditingReminder] =
    useState<ReminderItem | null>(null);

  /* =========================================================
     FIREBASE: LOAD RAVI + GAMES + REMINDER STATE
     ========================================================= */

  useEffect(() => {
  let active = true;
  let unsubscribeGames: (() => void) | undefined;
  let unsubscribeReminders: (() => void) | undefined;
  let unsubscribePatientReport: (() => void) | undefined;
  let unsubscribeSafetyAlert: (() => void) | undefined;

  const loadAssignedPatient = async () => {
    const caretaker = auth?.currentUser;

    if (!caretaker) {
      console.error("No authenticated caretaker found.");
      return;
    }

    try {
      // Find the patient assigned to this caretaker
      const q = query(
        collection(db, "users"),
        where("caretakerId", "==", caretaker.uid),
        where("role", "==", "patient")
      );

      const snapshot = await getDocs(q);

      if (!active) return;
      if (snapshot.empty) {
        setConnectionMessage("No patient is linked to this caregiver account.");
        return;
      }

      const patientDoc = snapshot.docs[0];
      const patientData = patientDoc.data();
      const patientId = patientDoc.id;
      setAssignedPatientId(patientId);

      // Show real patient name
      setPatient({
        ...INITIAL_PATIENT,
        fullName: patientData.name || "Linked patient",
        id: patientId,
        emergencyContacts: Array.isArray(patientData.emergencyContacts)
          ? patientData.emergencyContacts.filter((contact) =>
              contact && typeof contact.name === "string" && typeof contact.phone === "string" &&
              /^\+?[\d\s()-]+$/.test(contact.phone))
          : [],
        currentLatitude: typeof patientData.currentLatitude === "number" ? patientData.currentLatitude : NaN,
        currentLongitude: typeof patientData.currentLongitude === "number" ? patientData.currentLongitude : NaN,
        lastKnownLocation: typeof patientData.lastKnownLocation === "string" ? patientData.lastKnownLocation : "",
        lastLocationUpdate: typeof patientData.lastLocationUpdate === "string" ? patientData.lastLocationUpdate : "",
      });

      unsubscribePatientReport = onSnapshot(
        q,
        (assignedPatientsSnapshot) => {
          const assignedPatient = assignedPatientsSnapshot.docs[0];
          setAiReport(
            assignedPatient?.data().cognitiveReport ?? null
          );
        },
        (error) => {
          console.error("Assigned patient report listener failed:", error);
        }
      );

      unsubscribeSafetyAlert = onSnapshot(
        doc(db, "patients", patientId, "safetyAlerts", ACTIVE_SOS_ALERT_ID),
        (safetySnapshot) => {
          if (!safetySnapshot.exists() || safetySnapshot.data().type !== "SOS") {
            setAlerts((previous) => previous.filter((alert) => alert.id !== ACTIVE_SOS_ALERT_ID));
            return;
          }

          const safetyData = safetySnapshot.data();
          const createdAt = safetyData.createdAt?.toDate?.();
          const safetyAlert: AlertItem = {
            id: safetySnapshot.id,
            title: "Emergency SOS",
            description: "An SOS safety alert was requested for this patient.",
            type: "SOS",
            severity: "critical",
            timestamp: createdAt instanceof Date ? createdAt.toLocaleString() : "Just now",
            isResolved: safetyData.status === "resolved",
            ...(typeof safetyData.location === "string" && safetyData.location.trim()
              ? { location: safetyData.location.trim() }
              : {}),
          };

          setAlerts((previous) => [
            safetyAlert,
            ...previous.filter((alert) => alert.id !== ACTIVE_SOS_ALERT_ID),
          ]);
          setPatient((previous) => ({
            ...previous,
            status: safetyData.status === "active"
              ? "Emergency"
              : previous.status === "Emergency"
              ? "Safe"
              : previous.status,
          }));
        },
        (error) => console.error("Patient SOS listener failed:", error)
      );

      // =========================================================
      // REAL-TIME REMINDER SYNC
      // =========================================================
      const reminderRef = doc(
        db,
        "patients",
        patientId,
        "reminders",
        "today"
      );

      unsubscribeReminders = onSnapshot(
        reminderRef,
        (reminderSnapshot) => {
          setReminders(readReminderSchedule(reminderSnapshot.data()));
        },
        (error) => {
          console.error(
            "Reminder listener failed:",
            error
          );
        }
      );

      // =========================================================
      // REAL-TIME GAME RESULT SYNC
      // =========================================================
      const gamesRef = collection(
        db,
        "patients",
        patientId,
        "gameResults"
      );

      unsubscribeGames = onSnapshot(
        gamesRef,
        (resultsSnapshot) => {
  const gameHistory = [...resultsSnapshot.docs]
  .sort((a, b) => {
    const timeA =
      a.data().completedAt?.toMillis?.() || 0;

    const timeB =
      b.data().completedAt?.toMillis?.() || 0;

    return timeB - timeA;
  })
  .map((docSnap) => {
    const data = docSnap.data();
    return normalizeCognitiveGameResult(docSnap.id, data);
  });

  // Overall score is the average of each game's 0–100 performance.
  const overallScore = calculateCognitiveOverallScore(gameHistory);

  setCognitiveProgress({
    overallScore,

    improvementPercentage: 0,

    statusDescription:
      overallScore >= 80
        ? "Strong cognitive performance"
        : overallScore >= 60
        ? "Steady cognitive performance"
        : "Continued practice recommended",

    weeklyTrend: gameHistory.map(
      (game, index) => ({
        day: `Game ${index + 1}`,
        score: Math.max(
          0,
          Math.min(100, Number(game.score || 0))
        ),
      })
    ),

    gameHistory,
  });

  console.log(
    "REAL-TIME GAME UPDATE:",
    gameHistory
  );
},
(error) => {
        
          console.error(
            "Game results listener failed:",
            error
          );
        }
      );
    } catch (error) {
      if (active) setConnectionMessage("Could not load the linked patient. Try signing in again.");
      console.error("Could not load caregiver data:", error);
    }
  };

  loadAssignedPatient();

  // Clean up Firestore listeners
  return () => {
    active = false;
    if (unsubscribeGames) {
      unsubscribeGames();
    }

    if (unsubscribeReminders) {
      unsubscribeReminders();
    }

    if (unsubscribePatientReport) {
      unsubscribePatientReport();
    }
    if (unsubscribeSafetyAlert) {
      unsubscribeSafetyAlert();
    }
  };
}, []);

  /* =========================================================
     DERIVED GAME DATA
     ========================================================= */

  const gameHistory =
    cognitiveProgress.gameHistory;
  const memoryScore = cognitiveProgress.overallScore;

  /* =========================================================
     HANDLERS
     ========================================================= */

  const updateReminders = async (change: (items: ReminderItem[]) => ReminderItem[]) => {
    if (!assignedPatientId) throw new Error("No linked patient is available.");
    setActionError("");
    const schedule = doc(db, "patients", assignedPatientId, "reminders", "today");
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(schedule);
      const next = change(readReminderSchedule(snapshot.data()));
      transaction.set(schedule, { ...reminderScheduleData(next), updatedAt: serverTimestamp() }, { merge: true });
    });
  };

  const showReminderError = () => setActionError("Could not update the reminders. Check your connection and try again.");

  const handleToggleReminder = (id: string) => {
    void updateReminders((items) => items.map((item) =>
      item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
    )).catch(showReminderError);
  };

  const handleDeleteReminder = (id: string) => {
    void updateReminders((items) => items.filter((item) => item.id !== id)).catch(showReminderError);
  };

  const handleSaveReminder = (reminder: ReminderItem) =>
    updateReminders((items) => editingReminder
      ? items.map((item) => item.id === reminder.id ? { ...reminder, isCompleted: item.isCompleted } : item)
      : [reminder, ...items]);

  const handleOpenAddReminderModal = (
    reminder?: ReminderItem
  ) => {
    setEditingReminder(reminder || null);
    setIsReminderModalOpen(true);
  };

  const handleTriggerSos = async () => {
    if (!assignedPatientId) throw new Error("No linked patient is available.");
    await createOrActivateSosAlert(assignedPatientId, "caregiver");
    setActiveTab("alerts");
    setIsSosModalOpen(false);
  };

  const handleResolveAlert = async (id: string) => {
    if (id === ACTIVE_SOS_ALERT_ID) {
      const caregiver = auth?.currentUser;
      if (!assignedPatientId || !caregiver) return;
      try {
        setActionError("");
        await resolveSosAlert(assignedPatientId, caregiver.uid);
      } catch {
        setActionError("Could not resolve the SOS alert. Check your connection and try again.");
      }
      return;
    }

    setAlerts((previous) => {
      const updated = previous.map((alert) =>
        alert.id === id
          ? {
              ...alert,
              isResolved: true,
            }
          : alert
      );

      const hasCritical =
        updated.some(
          (alert) =>
            alert.severity === "critical" &&
            !alert.isResolved
        );

      if (!hasCritical) {
        setPatient((previousPatient) => ({
          ...previousPatient,
          status: "Safe",
        }));
      }

      return updated;
    });
  };

  const unresolvedAlertsCount =
    alerts.filter(
      (alert) => !alert.isResolved
    ).length;

  /* =========================================================
     CLEAN HOME SCREEN
     ========================================================= */

  const renderHomeScreen = () => {
    return (
      <div className="ms-caregiver-home space-y-4 pb-20">

        {/* Patient */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>

            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-wide font-bold text-slate-400">
                Patient
              </p>

              <h2 className="text-lg font-extrabold text-slate-900">
                {patient.fullName}
              </h2>

              <p className="text-xs text-slate-500">
                Cognitive care monitoring
              </p>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                patient.status === "Emergency"
                  ? "bg-rose-100 text-rose-700"
                  : patient.status ===
                    "Needs Attention"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {patient.status === "Emergency" ? "SOS active" : "Linked"}
            </span>

          </div>
        </div>

        {/* Safety */}
        <div className="grid grid-cols-2 gap-3">

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
            <ShieldCheck className="w-5 h-5 text-emerald-600 mb-2" />

            <p className="text-[10px] uppercase font-bold text-emerald-600">
              Safety
            </p>

            <p className="text-sm font-black text-emerald-800">
              {patient.status === "Emergency"
                ? "SOS active"
                : "No active SOS shown"}
            </p>
          </div>

          <button
            onClick={() =>
              setIsSosModalOpen(true)
            }
            className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-left"
          >
            <AlertTriangle className="w-5 h-5 text-rose-600 mb-2" />

            <p className="text-[10px] uppercase font-bold text-rose-600">
              Safety Control
            </p>

            <p className="text-sm font-black text-rose-700">
              SOS Alert
            </p>
          </button>

        </div>

        {/* Medication */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Pill className="w-4 h-4 text-emerald-600" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Medication
                </h3>

                <p className="text-[10px] text-slate-500">
                  Current caregiver schedule
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-emerald-700">
              {
                reminders.filter(
                  (item) =>
                    item.category ===
                      "Medicine" &&
                    item.isCompleted
                ).length
              }
              /
              {
                reminders.filter(
                  (item) =>
                    item.category ===
                    "Medicine"
                ).length
              }
            </span>

          </div>

          <button
            onClick={() =>
              setActiveTab("reminders")
            }
            className="w-full mt-3 pt-3 border-t border-slate-100 text-xs font-bold text-emerald-600 text-left"
          >
            View reminders →
          </button>

        </div>

        {/* Cognitive Report */}
        <div
          onClick={() =>
            setActiveTab("memory_progress")
          }
          className="bg-white border border-slate-200 rounded-2xl p-4 text-slate-900 cursor-pointer shadow-sm"
        >

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Brain className="w-6 h-6 text-emerald-700" />
              </div>

              <div>

                <p className="text-[10px] uppercase tracking-wide font-semibold text-emerald-800">
                  Game Activity Report
                </p>

                <div className="flex items-baseline gap-2">

                  <span className="text-3xl font-black">
  {aiReport?.overallScore ?? memoryScore}/100
</span>

                  <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2 py-1 rounded">
                    {aiReport?.totalSessions ?? aiReport?.sourceGameCount ?? gameHistory.length} sessions
                  </span>

                </div>

              </div>

            </div>

            <ChevronRight className="w-5 h-5 text-slate-400" />

          </div>

          <p className="text-xs text-slate-700 mt-2">
  {aiReport?.summary ||
    "A personalized report will be available after more activity."}
</p>
          {aiReport?.strengths?.length > 0 && (
            <p className="text-xs text-slate-600 mt-2">
              Strengths: {aiReport.strengths.slice(0, 2).map((item: any) => typeof item === "string" ? item : item.observation).filter(Boolean).join(" ")}
            </p>
          )}
          {aiReport?.areasToImprove?.length > 0 && (
            <p className="text-xs text-slate-600 mt-1">
              Practice areas: {aiReport.areasToImprove.slice(0, 2).map((item) => item.observation).join(" ")}
            </p>
          )}
          {aiReport?.personalizedRecommendations?.length > 0 && (
            <p className="text-xs text-slate-600 mt-1">
              {aiReport.personalizedRecommendations[0]}
            </p>
          )}
          {aiReport?.trendExplanation && (
            <p className="text-xs text-slate-600 mt-1">{aiReport.trendExplanation}</p>
          )}
          {aiReport?.domainInsights?.slice(0, 2).map((insight) => (
            <p key={insight.domain} className="text-xs text-slate-600 mt-1">
              {insight.domain}: {insight.observation}
            </p>
          ))}

        </div>

        {/* Games */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">

          <div className="flex items-center justify-between mb-3">

            <div className="flex items-center gap-2">

              <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center">
                <Trophy className="w-4 h-4 text-violet-600" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Memory Games
                </h3>

                <p className="text-[10px] text-slate-500">
                  Latest patient results
                </p>
              </div>

            </div>

            <button
              onClick={() =>
                setActiveTab("memory_progress")
              }
              className="text-xs font-bold text-emerald-600"
            >
              View All
            </button>

          </div>

          {gameHistory.length === 0 ? (

            <div className="text-center py-5">
              <Brain className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-500">
                No games recorded yet
              </p>
            </div>

          ) : (

            <div className="space-y-2.5">

              {gameHistory.slice(0, 10).map((game) => {

                const percentage =
                  game.maxScore > 0
                    ? Math.round(
                        (game.score /
                          game.maxScore) *
                          100
                      )
                    : 0;

                return (
                  <div
                    key={game.id}
                    className="rounded-xl border border-slate-200 p-3 bg-slate-50/60"
                  >

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-emerald-600" />
                      </div>

                      <div className="flex-1 min-w-0">

                        <div className="flex justify-between gap-2">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {game.gameName}
                          </h4>

                          <span className="text-xs font-black text-emerald-700">
                            {game.score}/
                            {game.maxScore}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                          <Clock className="w-3 h-3" />
                          {game.playedTime}
                        </div>

                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-emerald-700">
                          {percentage}%
                        </p>

                        <p className="text-[9px] font-semibold text-emerald-600">
                          Completed
                        </p>
                      </div>

                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden">

                      <div
                        className="h-1.5 bg-emerald-500 rounded-full"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />

                    </div>

                  </div>
                );
              })}

            </div>

          )}

        </div>

        {/* Alerts */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">

          <div className="flex items-center justify-between mb-3">

            <h3 className="text-sm font-bold text-slate-900">
              Recent Alerts
            </h3>

            <button
              onClick={() =>
                setActiveTab("alerts")
              }
              className="text-xs font-bold text-emerald-600"
            >
              View All
            </button>

          </div>

          {alerts.length === 0 ? (

            <div className="text-center py-4">
              <ShieldCheck className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-xs text-slate-500 mt-1">
                No recent alerts
              </p>
            </div>

          ) : (

            <div className="space-y-2">

              {alerts.slice(0, 2).map((alert) => (

                <div
                  key={alert.id}
                  className={`p-3 rounded-xl border ${
                    alert.severity === "critical"
                      ? "bg-rose-50 border-rose-200"
                      : alert.severity === "warning"
                      ? "bg-amber-50 border-amber-200"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >

                  <div className="flex items-start gap-2">

                    {alert.severity ===
                    "critical" ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" />
                    )}

                    <div className="flex-1">

                      <p className="text-xs font-bold text-slate-900">
                        {alert.title}
                      </p>

                      <p className="text-[10px] text-slate-500 mt-1">
                        {alert.description}
                      </p>

                    </div>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </div>
    );
  };

  if (!assignedPatientId) {
    return <main className="ms-session-message">
      <h1>Caregiver dashboard</h1>
      <p role="status">{connectionMessage}</p>
      <button type="button" className="ms-action" onClick={onSignOut}>Sign out</button>
    </main>;
  }

  return (
    <div className="ms-app-shell ms-caregiver-shell min-h-screen bg-slate-100 flex flex-col overflow-x-hidden">

      <HeaderBar
        patientStatus={patient.status}
        onSignOut={onSignOut}
        onTriggerSos={() =>
          setIsSosModalOpen(true)
        }
      />

      {actionError && <p className="px-4 py-2 text-rose-800" role="alert">{actionError}</p>}
      <div className="flex-1 min-h-0 flex flex-col">

        <MobileFrame
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          alertCount={
            unresolvedAlertsCount
          }
        >

          {activeTab === "home" && renderHomeScreen()}

          {activeTab === "monitoring" && (
            <MonitoringView
              patient={patient}
            />
          )}

          {activeTab === "reminders" && (
            <RemindersView
              reminders={reminders}
              onToggleReminder={
                handleToggleReminder
              }
              onDeleteReminder={
                handleDeleteReminder
              }
              onOpenAddModal={
                handleOpenAddReminderModal
              }
            />
          )}

          {activeTab === "alerts" && (
            <AlertsSafetyView
              patient={patient}
              alerts={alerts}
              onTriggerSos={() =>
                setIsSosModalOpen(true)
              }
              onResolveAlert={
                handleResolveAlert
              }
              onNavigateToLocation={() =>
                setActiveTab("location")
              }
            />
          )}

          {activeTab === "profile" && (
<PatientProfileView
  patient={patient}
  progress={cognitiveProgress}
  onSignOut={onSignOut}
/>
)}

          {activeTab === "memory_progress" && (
            <MemoryProgressView
              progress={cognitiveProgress}
              onBack={() =>
                setActiveTab("home")
              }
            />
          )}

          {activeTab === "location" && (
            <LocationMonitoringView
              patient={patient}
              onBack={() =>
                setActiveTab("alerts")
              }
            />
          )}

        </MobileFrame>

      </div>

      {/* SOS */}
      <SosModal
        isOpen={isSosModalOpen}
        onClose={() =>
          setIsSosModalOpen(false)
        }
        onConfirm={handleTriggerSos}
        patientName={patient.fullName}
      />

      {/* Add Reminder */}
      {isReminderModalOpen && <AddReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => {
          setIsReminderModalOpen(false);
          setEditingReminder(null);
        }}
        onSave={handleSaveReminder}
        existingReminder={editingReminder}
      />}

    </div>
);
}
 
export default App;
