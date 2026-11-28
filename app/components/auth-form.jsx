"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp, signIn } from "@/lib/supabase";

export default function AuthForm() {
  const [mode, setMode] = useState("signin");   // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        await signUp(email, password);
        setMessage("Account created — check your email, then sign in.");
      } else {
        await signIn(email, password);
        router.push("/");
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-overlay">
      <form className="auth-card" onSubmit={submit}>
        <h3>{mode === "signin" ? "Sign in" : "Create account"}</h3>

        <div className="auth-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
        </button>

        <p className="auth-switch">
          {mode === "signin" ? "No account?" : "Have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMessage("");
            }}
          >
            {mode === "signin" ? "Sign up" : "Sign in"}
          </button>
        </p>

        {message ? (
          <p className={`auth-message${message.includes("created") ? "" : " error"}`}>
            {message}
          </p>
        ) : null}

        <Link className="auth-back" href="/">
          ← Back to the map
        </Link>
      </form>
    </div>
  );
}
