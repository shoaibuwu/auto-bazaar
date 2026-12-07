import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import NotificationsDropdown from "./NotificationsDropdown";

export default function Header({
  favoritesCount = 0,
  isDarkMode = false,
  onToggleTheme,
  onOpenSearch,
  onOpenAuth,
}) {
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount, unreadNotificationCount, isConnected } = useSocket();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setIsDropdownOpen(false);
    setIsNotificationsOpen(false);
  }, [location.pathname]);

  // Close dropdown on click outside, Escape key, or route navigation
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.target?.closest?.("[data-account-menu-trigger]")) {
        return;
      }
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };
    const handleOpenAccountMenu = () => {
      setIsDropdownOpen((prev) => !prev);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("autobazaar:toggle-account-menu", handleOpenAccountMenu);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("autobazaar:toggle-account-menu", handleOpenAccountMenu);
    };
  }, []);

  useEffect(() => {
    setIsDropdownOpen(false);
  }, [location.pathname]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-colors duration-200">
      <div className="h-16 max-w-7xl mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex items-center justify-between gap-space-md">
        
        {/* Brand Logo & Country Tag */}
        <div className="flex items-center gap-space-md">
          <Link className="flex items-center gap-2" to="/">
            <span className="material-symbols-outlined text-primary text-28 md:text-32 font-bold select-none">
              directions_car
            </span>
            <span className="font-title text-title font-bold tracking-tight text-on-surface">
              AutoBazaar
            </span>
          </Link>
          <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm text-label-sm uppercase tracking-wider font-semibold border border-outline-variant/30">
            Pakistan
          </span>
        </div>

        {/* Desktop Navigation Links (Pill Bar matching design screenshot) */}
        <nav className="hidden md:flex items-center p-1 rounded-full bg-surface-container/60 border border-outline-variant/30 text-sm">
          <Link
            aria-current={location.pathname === "/" ? "page" : undefined}
            className={`px-4 py-1.5 rounded-full transition-all ${
              location.pathname === "/"
                ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                : "font-medium text-on-surface-variant hover:text-on-surface"
            }`}
            to="/"
          >
            Used Cars
          </Link>
          <Link
            aria-current={location.pathname === "/inspections" ? "page" : undefined}
            className={`px-4 py-1.5 rounded-full transition-all ${
              location.pathname === "/inspections"
                ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                : "font-medium text-on-surface-variant hover:text-on-surface"
            }`}
            to="/inspections"
          >
            Inspections
          </Link>
          <Link
            aria-current={location.pathname === "/sell" ? "page" : undefined}
            className={`px-4 py-1.5 rounded-full transition-all ${
              location.pathname === "/sell"
                ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                : "font-medium text-on-surface-variant hover:text-on-surface"
            }`}
            to="/sell"
          >
            Sell Your Car
          </Link>
          {isAuthenticated && (
            <Link
              aria-current={location.pathname === "/buyer-dashboard" ? "page" : undefined}
              className={`px-4 py-1.5 rounded-full transition-all ${
                location.pathname === "/buyer-dashboard"
                  ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                  : "font-medium text-on-surface-variant hover:text-on-surface"
              }`}
              to="/buyer-dashboard"
            >
              Buyer Dashboard
            </Link>
          )}
          {isAuthenticated && (
            <Link
              aria-current={location.pathname === "/notifications" ? "page" : undefined}
              className={`px-4 py-1.5 rounded-full transition-all ${
                location.pathname === "/notifications"
                  ? "bg-surface-container-lowest text-on-surface font-semibold shadow-sm"
                  : "font-medium text-on-surface-variant hover:text-on-surface"
              }`}
              to="/notifications"
            >
              Notifications
            </Link>
          )}
          {user?.role === "admin" && (
            <Link
              className="px-3.5 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider text-amber-500 hover:bg-amber-500/10 transition-colors flex items-center gap-1 border border-amber-500/30"
              to="/admin"
            >
              <span className="material-symbols-outlined text-sm">shield_person</span>
              Admin Queue
            </Link>
          )}
        </nav>

        {/* Right Action Icons & Profile */}
        <div className="flex items-center gap-2">
          {/* Quick Search Bar Shortcut */}
          <button
            aria-label="Search listings"
            onClick={onOpenSearch}
            className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:border-outline transition-all shadow-sm"
            type="button"
          >
            <span className="material-symbols-outlined text-lg leading-none">search</span>
            <span className="font-body-sm text-body-sm hidden md:inline text-outline">
              Search cars...
            </span>
            <kbd className="font-label-sm text-[11px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant border border-outline-variant/40">
              ⌘K
            </kbd>
          </button>

          {/* Saved / Favorites Link */}
          <Link
            to="/saved"
            aria-label="Saved Cars"
            title="Saved Cars"
            className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-colors ${
              location.pathname === "/saved"
                ? "bg-surface-container text-primary"
                : "hover:bg-surface-container text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span
              className="material-symbols-outlined text-xl"
              style={
                location.pathname === "/saved"
                  ? { fontVariationSettings: "'FILL' 1" }
                  : undefined
              }
            >
              favorite
            </span>
            {favoritesCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-primary text-on-primary font-label-sm text-[10px] font-semibold leading-none shadow-sm">
                {favoritesCount}
              </span>
            )}
          </Link>

          {/* Messages / Live Inquiries Link with Real-Time Unread Badge */}
          <Link
            to="/inquiries"
            aria-label="Messages & Inquiries"
            title={isConnected ? "Messages & Inquiries (Live)" : "Messages & Inquiries"}
            className="relative flex items-center justify-center w-9 h-9 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-xl">forum</span>
            {unreadCount > 0 ? (
              <span className="absolute top-0.5 right-0.5 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white font-label-sm text-[10px] font-bold leading-none shadow-sm animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : isAuthenticated && isConnected ? (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-surface" />
            ) : null}
          </Link>

          {/* Notifications Bell with Real-Time Dropdown Popover */}
          {isAuthenticated && (
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                title="Notifications"
                onClick={() => setIsNotificationsOpen((prev) => !prev)}
                className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-colors ${
                  isNotificationsOpen || location.pathname === "/notifications"
                    ? "bg-surface-container text-primary"
                    : "hover:bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-xl">notifications</span>
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#6366F1] text-white font-label-sm text-[10px] font-bold leading-none shadow-sm animate-pulse">
                    {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                  </span>
                )}
              </button>

              <NotificationsDropdown
                isOpen={isNotificationsOpen}
                onClose={() => setIsNotificationsOpen(false)}
              />
            </div>
          )}

          {/* Dark / Light Mode Toggle */}
          <button
            aria-label="Toggle dark/light theme"
            onClick={onToggleTheme}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant/50 hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-xl">
              {isDarkMode ? "light_mode" : "dark_mode"}
            </span>
          </button>

          {/* User Profile / Auth Area */}
          <div className="relative flex items-center pl-1" ref={dropdownRef}>
            {isAuthenticated ? (
              <div>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="relative flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-semibold text-sm ring-2 ring-primary/30 hover:opacity-90 transition-all focus:outline-none"
                  aria-label="User menu"
                >
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-surface"></span>
                </button>

                {/* Dropdown Menu */}
                {isDropdownOpen && (
                  <div className="absolute right-0 top-11 w-56 p-2 rounded-2xl bg-surface-container-lowest border border-outline-variant/40 shadow-xl animate-in fade-in zoom-in-95 duration-150 z-50">
                    <div className="px-3 py-2 border-b border-outline-variant/30">
                      <p className="font-semibold text-sm text-on-surface truncate">{user.name}</p>
                      <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-primary/10 text-primary">
                        {user.role}
                      </span>
                    </div>

                    <div className="py-1">
                      {user.role === "seller" && (
                        <Link
                          to="/sell?tab=listings"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">garage</span>
                          My Listings
                        </Link>
                      )}

                      {user.role === "admin" && (
                        <Link
                          to="/admin"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        >
                          <span className="material-symbols-outlined text-base">admin_panel_settings</span>
                          Moderation Queue
                        </Link>
                      )}

                      <Link
                        to="/inquiries"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-base">forum</span>
                          <span>Inquiries & Messages</span>
                        </div>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                            {unreadCount}
                          </span>
                        )}
                      </Link>

                      <Link
                        to="/buyer-dashboard"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">dashboard</span>
                        <span>Buyer Dashboard</span>
                      </Link>

                      <Link
                        to="/seller-dashboard"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">storefront</span>
                        <span>Seller Dashboard</span>
                      </Link>

                      <Link
                        to="/notifications"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-base">notifications</span>
                          <span>Notifications</span>
                        </div>
                        {unreadNotificationCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#6366F1] text-white">
                            {unreadNotificationCount}
                          </span>
                        )}
                      </Link>

                      <Link
                        to="/saved"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-base">favorite</span>
                          <span>Saved Cars</span>
                        </div>
                        {favoritesCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary">
                            {favoritesCount}
                          </span>
                        )}
                      </Link>

                      <Link
                        to="/profile"
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">badge</span>
                        <span>Profile & Settings</span>
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-outline-variant/30">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-error hover:bg-error/10 rounded-lg transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">logout</span>
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary hover:opacity-95 transition-all shadow-sm focus:outline-none"
                aria-label="Sign In"
                title="Sign In"
              >
                <span className="material-symbols-outlined text-xl">person</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </header>
  );
}
