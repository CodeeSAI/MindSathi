import { lazy, Suspense, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import LoginPage from "./auth/LoginPage";
import LandingPage from "./LandingPage";
import { auth, db } from "./firebase";
import { useOnline } from "./useOnline";
import { flushOfflineGameResults } from "./services/adaptiveCognitiveEngine";

type Role = "patient" | "caretaker";
const CaretakerApp = lazy(() => import("./CaretakerApp"));
const PatientApp = lazy(() => import("./patient/App"));

function savePatientSession(uid: string, role: Role) {
  try {
    if (role === "patient") localStorage.setItem("mindsathi:last-patient", uid);
    else localStorage.removeItem("mindsathi:last-patient");
  } catch {
    // The current session still works when the browser disables storage.
  }
}

function isCachedPatient(uid: string) {
  try {
    return localStorage.getItem("mindsathi:last-patient") === uid;
  } catch {
    return false;
  }
}

export default function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [page, setPage] = useState<"landing" | "login" | "practice">("landing");
  const [loading, setLoading] = useState(Boolean(auth));
  const online = useOnline();

  useEffect(() => {
    if (!auth) return;
    let active = true;
    let first = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const initial = first;
      first = false;
      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }
      if (!initial) return;

      try {
        if (!navigator.onLine) {
          if (isCachedPatient(user.uid)) setRole("patient");
          return;
        }
        const account = await getDoc(doc(db, "users", user.uid));
        const currentRole = account.data()?.role;
        if (active && auth?.currentUser?.uid === user.uid &&
          (currentRole === "patient" || currentRole === "caretaker")) {
          savePatientSession(user.uid, currentRole);
          setRole(currentRole);
        }
      } catch {
        if (active && !navigator.onLine && isCachedPatient(user.uid)) setRole("patient");
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const uid = auth?.currentUser?.uid;
    if (role === "patient" && online && uid) void flushOfflineGameResults(uid);
  }, [online, role]);

  const leaveSession = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      try { localStorage.removeItem("mindsathi:last-patient"); } catch { /* Storage is optional. */ }
      setPage("landing");
    } catch {
      setPage("login");
    }
  };

  if (loading) return <main className="ms-session-message" role="status">Opening MindSathi…</main>;
  const opening = <main className="ms-session-message" role="status">Opening MindSathi…</main>;
  if (role === "patient") return <Suspense fallback={opening}><PatientApp onSignOut={leaveSession} /></Suspense>;
  if (role === "caretaker") {
    return online
      ? <Suspense fallback={opening}><CaretakerApp onSignOut={leaveSession} /></Suspense>
      : <main className="ms-session-message">
          <h1>Caregiver tools need a connection</h1>
          <p>Reconnect to view patient updates or deliver alerts.</p>
          <button className="ms-action" onClick={leaveSession}>Sign out</button>
        </main>;
  }
  if (page === "practice" && !auth?.currentUser) {
    return <Suspense fallback={opening}><PatientApp practice onExit={() => setPage("landing")} /></Suspense>;
  }
  if (page === "login") {
    return <LoginPage onBack={() => setPage("landing")} onLogin={(nextRole) => {
      if (auth?.currentUser) savePatientSession(auth?.currentUser.uid, nextRole);
      setRole(nextRole);
      setPage("landing");
    }} />;
  }

  return <LandingPage
    onSignIn={() => setPage("login")}
    onPractice={() => setPage("practice")}
    canPractice={!auth?.currentUser}
  />;
}
