import { useEffect, useState } from "react";
import { getSession, logout, type User } from "../api/client";
import { Welcome } from "../features/marketing/Welcome";
import { AuthPage } from "../features/auth/AuthPage";
import { Workspace } from "../features/study/Workspace";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState(window.location.pathname);
  const [error, setError] = useState("");
  function navigate(path: string) {
    if (path !== "/" && !user) setChecking(true);
    window.history.pushState({}, "", path);
    setPage(path);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    let active = true;
    // The public welcome page works without an API connection. Restore a
    // session when an account or workspace route actually needs one.
    if (["/login", "/register", "/workspace"].includes(page) && !user) {
      setChecking(true);
      void getSession()
        .then((value) => {
          if (active) setUser(value);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setChecking(false);
        });
    } else {
      setChecking(false);
    }
    const pop = () => {
      setChecking(true);
      setPage(window.location.pathname);
    };
    const expired = () => {
      setUser(null);
      navigate("/login");
    };
    window.addEventListener("popstate", pop);
    window.addEventListener("session-expired", expired);
    return () => {
      active = false;
      window.removeEventListener("popstate", pop);
      window.removeEventListener("session-expired", expired);
    };
  }, [page]);
  useEffect(() => {
    if (!checking && page === "/workspace" && !user) navigate("/login");
    if (!checking && user && (page === "/login" || page === "/register"))
      navigate("/workspace");
  }, [checking, page, user]);
  async function signOut() {
    try {
      await logout();
      setUser(null);
      setError("");
      navigate("/");
    } catch {
      setError("Could not sign out. Please try again.");
    }
  }
  if (page === "/workspace" && user)
    return (
      <>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        <Workspace user={user} onLogout={() => void signOut()} />
      </>
    );
  if (page === "/workspace" && checking)
    return (
      <div className="session-loading" role="status">
        Opening your workspace…
      </div>
    );
  if (page === "/login" || page === "/register")
    return (
      <AuthPage
        key={page}
        mode={page === "/login" ? "login" : "register"}
        navigate={navigate}
        onAuthenticated={(value) => {
          setUser(value);
          navigate("/workspace");
        }}
      />
    );
  return <Welcome navigate={navigate} signedIn={!!user} />;
}
