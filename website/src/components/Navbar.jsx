import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, Moon, ShieldCheck, Sun, X } from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/scanner", label: "URL Scanner" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/history", label: "History" },
  { to: "/ml-engine", label: "ML Engine" },
  { to: "/extension", label: "Extension" },
  { to: "/about", label: "About" },
  { to: "/settings", label: "Settings" }
];

export default function Navbar({ theme, onToggleTheme, backendStatus }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const statusBadge = (() => {
    if (backendStatus === "online") {
      return { dot: "bg-emerald-400 shadow-[0_0_8px_#34d399]", text: "API Online" };
    }
    if (backendStatus === "offline") {
      return { dot: "bg-rose-500", text: "API Offline" };
    }
    return { dot: "bg-amber-400", text: "Checking API" };
  })();

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-slate-950/85 text-slate-100 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 text-decoration-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">PhishGuard AI</span>
            <span className="block text-[11px] text-slate-400">ML Phishing Defense</span>
          </div>
        </NavLink>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-400"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            className="hidden items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-200 sm:flex"
            title="Live Flask REST API connection status"
          >
            <span className={`h-2 w-2 rounded-full ${statusBadge.dot}`} />
            <span>{statusBadge.text}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark or light theme"
            className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-2 text-slate-200 transition hover:border-cyan-400/50"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-2 text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-cyan-500/15 bg-slate-950/95 px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? "bg-cyan-500/20 text-cyan-300" : "text-slate-300 hover:bg-slate-800/70"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
