import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import LanguageSelector from "./LanguageSelector";
import BaseLanguagePicker from "./BaseLanguagePicker";
import { UserAvatar } from "./Avatar";
import { Icon } from "./Icon";
import { useI18n } from "../i18n/i18n-context";
import "./Sidebar.css";

// Iris sits in the middle, the same place on a phone and on a computer, and
// is drawn to stand out (`featured`): raised and larger in the phone's bottom
// bar, with a gradient frame in the sidebar.
const navItems = [
  { path: "/", label: "nav.dashboard", icon: "home" },
  { path: "/learn", label: "nav.learn", icon: "path" },
  { path: "/iris", label: "nav.iris", icon: "sparkles", featured: true },
  { path: "/flashcards", label: "nav.flashcards", icon: "cards" },
  { path: "/favorites", label: "nav.favorites", icon: "star" },
];

// Position of the current page in the nav (-1 if none), matched like NavLink.
const activeIndex = (pathname) =>
  navItems.findIndex((item) =>
    item.path === "/"
      ? pathname === "/"
      : pathname === item.path || pathname.startsWith(`${item.path}/`),
  );

function Sidebar() {
  const { user, logout } = useAuth();
  const { targetLanguage, shownBase, changeBaseLanguage } = useLanguage();
  const { pathname } = useLocation();
  const { t } = useI18n();
  const active = activeIndex(pathname);

  return (
    <>
      {/* Mobile-only top bar: logo, language and logout */}
      <header className="mobile-topbar">
        <span className="sidebar-logo-text gradient-text">Glossia</span>
        <div className="mobile-topbar-actions">
          <LanguageSelector />
          <Link
            className="icon-btn"
            to="/account"
            aria-label={t("nav.account")}
            title={t("nav.account")}
          >
            <UserAvatar user={user} size="sm" />
          </Link>
          <button
            className="icon-btn"
            onClick={logout}
            aria-label={t("nav.logOut")}
            title={t("nav.logOut")}
          >
            <Icon name="logout" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="sidebar-logo-text gradient-text">Glossia</span>
          <span className="sidebar-version">v2</span>
        </div>

        {/* On phones the top bar has no room for "I speak": it's on Account. */}
        <div className="sidebar-lang">
          <span className="sidebar-label">{t("nav.learning")}</span>
          <LanguageSelector />
          <BaseLanguagePicker
            className="compact sidebar-base"
            value={shownBase}
            onChange={changeBaseLanguage}
            learning={targetLanguage}
          />
        </div>

        <nav
          className="sidebar-nav"
          aria-label={t("nav.main")}
          style={{ "--active": active, "--count": navItems.length }}
        >
          {/* One marker for the whole nav, so it can slide to the current page. */}
          {active >= 0 && <span className="nav-indicator" aria-hidden="true" />}
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `nav-item ${item.featured ? "nav-item-featured" : ""} ${isActive ? "active" : ""}`
              }
            >
              {item.featured ? (
                <span className="nav-orb">
                  <Icon name={item.icon} className="nav-icon" />
                </span>
              ) : (
                <Icon name={item.icon} className="nav-icon" />
              )}
              <span className="nav-label">{t(item.label)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link className="sidebar-user" to="/account" title={t("nav.account")}>
            <UserAvatar user={user} />
            <div className="sidebar-user-info">
              <p className="sidebar-username">{user?.username}</p>
              <p className="sidebar-email">{user?.email}</p>
            </div>
          </Link>
          <button className="logout-btn" onClick={logout}>
            <Icon name="logout" size={18} /> {t("nav.logOut")}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
