import React, { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { ThemeProvider } from "./context/ThemeContext";
import AmbientBackground from "./components/AmbientBackground";
import Nav from "./components/Nav";
import PageTransition from "./components/motion/PageTransition";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import QuestionsPage from "./pages/QuestionsPage";
import AgentSelectionPage from "./pages/AgentSelectionPage";
import DashboardPage from "./pages/DashboardPage";
import HistoryPage from "./pages/HistoryPage";
import AgentSettingsPage from "./pages/AgentSettingsPage";
import ProfilePage from "./pages/ProfilePage";
import { supabase } from "./lib/supabase";
import {
  clearUserSessionStorage,
  fetchCurrentUser,
  getAuthToken,
  syncSupabaseSessionWithBackend,
} from "./services/api";

// Single source of truth mapping the app's logical "environments" to real URLs.
const KEY_TO_PATH = {
  landing: "/",
  auth: "/auth",
  questions: "/idea",
  select: "/idea/select",
  results: "/dashboard",
  dashboard: "/dashboard",
  history: "/history",
  settings: "/settings",
  profile: "/profile",
};
const PATH_TO_KEY = Object.fromEntries(
  Object.entries(KEY_TO_PATH).map(([k, v]) => [v, k])
);

// Protected routes requiring authentication
function RequireAuth({ user, children }) {
  const location = useLocation();
  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }
  return children;
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [customAgents, setCustomAgents] = useState(() => {
    const saved = localStorage.getItem("custom_agents");
    return saved ? JSON.parse(saved) : {};
  });

  const go = (key) => navigate(KEY_TO_PATH[key] || "/");
  const currentKey = PATH_TO_KEY[location.pathname] || (location.pathname === "/results" ? "results" : "landing");

  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      clearUserSessionStorage();
      if (supabase) {
        supabase.auth.signOut().catch(() => {});
      }
    }
  }, [user]);

  // Verify existing backend JWT session or complete Supabase OAuth redirect callback
  useEffect(() => {
    let active = true;
    const syncSession = async () => {
      if (getAuthToken()) {
        const verified = await fetchCurrentUser();
        if (active && verified) {
          setUser(verified);
        }
      } else if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (active && data?.session && !user) {
          try {
            const backendUser = await syncSupabaseSessionWithBackend(data.session);
            if (active && backendUser) {
              setUser(backendUser);
            }
          } catch {
            // Handled inline on AuthPage if user is on /auth
          }
        }
      }
    };
    syncSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("custom_agents", JSON.stringify(customAgents));
  }, [customAgents]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // All authenticated pages use WorkspaceLayout with unified sidebar
  const isWorkspacePage = ["results", "dashboard", "settings", "profile", "history", "questions", "select"].includes(currentKey);

  return (
    <div className="min-h-screen text-text transition-colors duration-300">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 px-4 py-2 rounded-lg bg-accent text-accentInk text-xs font-semibold shadow-studio-md"
      >
        Skip to content
      </a>
      <AmbientBackground />
      {!isWorkspacePage && <Nav go={go} current={currentKey} user={user} setUser={setUser} />}
      <main id="main-content" tabIndex={-1} className="relative z-10 outline-none">
        <AnimatePresence mode="wait" initial={false}>
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
              element={
                <PageTransition>
                  <LandingPage go={go} user={user} />
                </PageTransition>
              }
            />
            <Route
              path="/auth"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <PageTransition>
                    <AuthPage go={go} setUser={setUser} />
                  </PageTransition>
                )
              }
            />
            <Route
              path="/idea"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <QuestionsPage go={go} user={user} setUser={setUser} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route
              path="/idea/select"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <AgentSelectionPage go={go} user={user} setUser={setUser} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route path="/results" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <DashboardPage go={go} user={user} setUser={setUser} customAgents={customAgents} setCustomAgents={setCustomAgents} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route
              path="/history"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <HistoryPage go={go} user={user} setUser={setUser} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <AgentSettingsPage go={go} user={user} setUser={setUser} customAgents={customAgents} setCustomAgents={setCustomAgents} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth user={user}>
                  <PageTransition>
                    <ProfilePage go={go} user={user} setUser={setUser} />
                  </PageTransition>
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </MotionConfig>
    </ThemeProvider>
  );
}
