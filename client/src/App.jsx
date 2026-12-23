import { lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { I18nProvider } from "./i18n/I18nProvider";
import { ProtectedLayout, PublicOnly } from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import AuthCallback from "./pages/AuthCallback";
import Home from "./pages/Home";
import Learn from "./pages/Learn";
import CategorySelect from "./pages/CategorySelect";
import Flashcards from "./pages/Flashcards";
import Favorites from "./pages/Favorites";
import Account from "./pages/Account";
import Iris from "./pages/Iris";
import Badges from "./pages/Badges";

// The largest page loads in its own file, so the first screen downloads
// less. The layouts show a loader while it arrives.
const loadLesson = () => import("./pages/Lesson");
const Lesson = lazy(loadLesson);

function App() {
  // Once the first screen is up, fetch it in the background, so opening a
  // lesson doesn't wait for one more download.
  useEffect(() => {
    const timer = setTimeout(loadLesson, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AuthProvider>
      <LanguageProvider>
        <I18nProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicOnly />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
              </Route>
              <Route path="/auth/callback" element={<AuthCallback />} />
              {/* Logged in or not: the emailed links must always open. */}
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />

              <Route element={<ProtectedLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/learn" element={<Learn />} />
                <Route path="/flashcards" element={<CategorySelect />} />
                <Route path="/flashcards/:deckId" element={<Flashcards />} />
                <Route path="/iris" element={<Iris />} />
                {/* The translator was replaced by Iris; old links land there. */}
                <Route path="/translator" element={<Navigate to="/iris" replace />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/account" element={<Account />} />
                <Route path="/badges" element={<Badges />} />
              </Route>
              {/* Lessons are full-screen, without the sidebar */}
              <Route element={<ProtectedLayout bare />}>
                <Route path="/learn/:lessonId" element={<Lesson />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </I18nProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
