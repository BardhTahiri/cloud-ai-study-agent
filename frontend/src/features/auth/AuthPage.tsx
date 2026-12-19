import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  LoaderCircle,
} from "lucide-react";
import { authenticate, type User } from "../../api/client";
import { Brand, StudyPreview } from "../../shared/ui/StudyPreview";

type Props = {
  mode: "login" | "register";
  navigate: (path: string) => void;
  onAuthenticated: (user: User) => void;
};
export function AuthPage({ mode, navigate, onAuthenticated }: Props) {
  const registration = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const errors: Record<string, string> = {};
    if (registration && !name) errors.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = "Enter a valid email address.";
    if (password.length < 12)
      errors.password = "Use at least 12 characters for your password.";
    setFields(errors);
    setError("");
    if (Object.keys(errors).length) {
      (
        form.elements.namedItem(Object.keys(errors)[0]) as HTMLInputElement
      )?.focus();
      return;
    }
    setBusy(true);
    try {
      onAuthenticated(await authenticate(mode, { name, email, password }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-shell">
      <a className="skip-link" href="#auth-form">
        Skip to sign in
      </a>
      <div className="auth-story">
        <Brand onClick={() => navigate("/")} />
        <div className="auth-story-copy">
          <span className="portal-kicker">Cloud AI Study Agent</span>
          <h2>
            A little structure.
            <br />A lot to learn.
          </h2>
          <p>
            Your notes become summaries, quizzes, and a plan for what comes
            next.
          </p>
        </div>
        <StudyPreview compact />
        <div className="auth-story-footer">
          <span>Made for your next chapter.</span>
          <span>01 / 03</span>
        </div>
      </div>
      <main className="auth-main">
        <button className="portal-link auth-back" onClick={() => navigate("/")}>
          <ArrowLeft size={16} /> Back to home
        </button>
        <div className="auth-form-wrap" id="auth-form">
          <span className="auth-symbol">
            <LockKeyhole size={23} strokeWidth={1.4} />
          </span>
          <span className="portal-kicker">Your study space</span>
          <h1>{registration ? "Start your next chapter." : "Welcome back."}</h1>
          <p>
            {registration
              ? "Create an account to keep your courses and study packages together."
              : "Sign in to pick up where you left off."}
          </p>
          <form onSubmit={submit} noValidate aria-busy={busy}>
            {registration && (
              <div className="auth-field">
                <label htmlFor="auth-name">Name</label>
                <input
                  id="auth-name"
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  aria-invalid={!!fields.name}
                  aria-describedby={fields.name ? "name-error" : undefined}
                />
                {fields.name && (
                  <span className="field-error" id="name-error">
                    {fields.name}
                  </span>
                )}
              </div>
            )}
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                aria-invalid={!!fields.email}
                aria-describedby={fields.email ? "email-error" : undefined}
              />
              {fields.email && (
                <span className="field-error" id="email-error">
                  {fields.email}
                </span>
              )}
            </div>
            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-input">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    registration ? "new-password" : "current-password"
                  }
                  maxLength={128}
                  aria-invalid={!!fields.password}
                  aria-describedby="password-hint"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <span
                id="password-hint"
                className={fields.password ? "field-error" : "field-hint"}
              >
                {fields.password || "At least 12 characters."}
              </span>
            </div>
            <button className="portal-button" type="submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="rotating-icon" size={18} />{" "}
                  {registration ? "Creating your account…" : "Signing in…"}
                </>
              ) : (
                <>
                  {registration ? "Create an account" : "Sign in"}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
            <p className="auth-status" role="alert">
              {error}
            </p>
          </form>
          <p className="auth-switch">
            {registration
              ? "Already have an account?"
              : "New to Cloud Study Agent?"}{" "}
            <button
              className="portal-link"
              onClick={() => navigate(registration ? "/login" : "/register")}
            >
              {registration ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
        <p className="auth-bottom">
          <LockKeyhole size={13} /> A personal workspace for your course
          material.
        </p>
      </main>
    </div>
  );
}
