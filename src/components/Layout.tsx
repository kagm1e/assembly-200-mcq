import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { getTheme, setTheme, type Theme } from "../theme";

const NAV_ITEMS: Array<{ to: string; label: string; end?: boolean }> = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/quiz", label: "Luyện tập" },
  { to: "/questions", label: "Ngân hàng câu hỏi" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => getTheme());

  const doiTheme = (t: Theme) => {
    setTheme(t);
    setThemeState(t);
  };

  const options: Array<{ value: Theme; label: string }> = [
    { value: "sang", label: "Sáng" },
    { value: "toi", label: "Tối" },
    { value: "sepia", label: "Sepia" },
  ];

  return (
    <div className="min-h-screen flex flex-col text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--bg-card)] sticky top-0 z-20 shadow-[0_6px_24px_-20px_rgba(10,40,70,0.65)]">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="brand flex items-center gap-2.5 min-w-0">
            <span className="brand-logo" aria-hidden="true">
              <span className="brand-logo__letter">A</span>
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-sm sm:text-base font-bold text-[var(--text)] truncate">
                Assembly
              </span>
              <span className="block text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                IA-32 · MASM · Irvine32
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            {options.map((o) => (
              <button
                key={o.value}
                onClick={() => doiTheme(o.value)}
                className={`theme-btn ${theme === o.value ? "theme-btn--active" : ""}`}
                aria-pressed={theme === o.value}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <nav className="border-t border-[var(--border)]">
          <div className="max-w-5xl mx-auto px-4 flex gap-5 overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-tab ${isActive ? "nav-tab--active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[var(--border)] bg-[var(--bg-card)] mt-10">
        <div className="max-w-5xl mx-auto px-4 py-6 text-sm text-[var(--text-muted)]">
          manh khang dep trai vcl
        </div>
      </footer>
    </div>
  );
}
