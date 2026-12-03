import { useState, type FormEvent } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { ArrowLeft } from "lucide-react";
import { auth, db } from "../firebase";
import { useOnline } from "../useOnline";

interface LoginPageProps {
  onLogin: (role: "patient" | "caretaker") => void;
  onBack: () => void;
}

export default function LoginPage({ onLogin, onBack }: LoginPageProps) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const online = useOnline();

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !online || !auth) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    setError("");
    setLoading(true);
    let signedIn = false;

    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      signedIn = true;
      const account = await getDoc(doc(db, "users", credential.user.uid));
      const role = account.data()?.role;
      if (role === "patient" || role === "caretaker") {
        onLogin(role);
      } else {
        await signOut(auth);
        setError("This account is missing a MindSathi role. Contact the person who set up your account.");
      }
    } catch (err) {
      if (signedIn) await signOut(auth).catch(() => {});
      const code = typeof err === "object" && err !== null && "code" in err ? err.code : "";
      const messages: Record<string, string> = {
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/too-many-requests": "Too many attempts. Try again later.",
        "auth/network-request-failed": "Check your internet connection and try again.",
      };
      setError(messages[String(code)] ?? "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="ms-login">
      <section className="ms-login-brand" aria-label="MindSathi">
        <button className="ms-login-back" onClick={onBack} disabled={loading}>
          <ArrowLeft size={18} aria-hidden="true" /> Home
        </button>
        <div className="ms-login-brand-copy">
          <img src="/logo.png" alt="MindSathi" />
          <p>A little more connection, every day.</p>
        </div>
      </section>
      <section className="ms-login-panel" aria-labelledby="ms-login-heading">
        <form onSubmit={handleLogin} aria-busy={loading}>
          <h1 id="ms-login-heading">Welcome back</h1>
          <p>Sign in to your MindSathi care space.</p>
          <label htmlFor="ms-login-email">Email</label>
          <input id="ms-login-email" name="email" type="email" autoComplete="username" required />
          <label htmlFor="ms-login-password">Password</label>
          <input id="ms-login-password" name="password" type="password" autoComplete="current-password" required />
          {!online && <p role="status">Connect to the internet to sign in.</p>}
          {online && !auth && <p role="status">Account sign-in is unavailable. You can still use offline practice from Home.</p>}
          {error && <p className="ms-login-error" role="alert">{error}</p>}
          <button className="ms-action" type="submit" disabled={loading || !online || !auth}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
