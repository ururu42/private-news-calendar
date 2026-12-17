/** Базовые UI-элементы: плитка, пустое состояние, ошибка, скелетон. */

import type { ReactNode } from "react";

export function Tile({
  title,
  emoji,
  accent,
  badge,
  badgeClass,
  className,
  children,
}: {
  title: string;
  emoji?: string;
  accent: "violet" | "cyan" | "green" | "amber" | "pink";
  badge?: ReactNode;
  badgeClass?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`tile tile--${accent} ${className ?? ""}`}>
      <header className="tile-head">
        <h2 className="tile-title">
          {emoji && <span className="t-emoji">{emoji}</span>}
          {title}
        </h2>
        {badge != null && <span className={`tile-badge ${badgeClass ?? ""}`}>{badge}</span>}
      </header>
      <div className="tile-body">{children}</div>
    </section>
  );
}

export function EmptyState({ icon, text, sub, children }: { icon: string; text: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <p>{text}</p>
      {sub && <p className="empty-sub">{sub}</p>}
      {children}
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="error-state">
      <div className="error-icon">⚠️</div>
      <p>{text}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          ↻ Повторить
        </button>
      )}
    </div>
  );
}

export function Skeleton({ height = 16, width }: { height?: number; width?: string }) {
  return <div className="skeleton" style={{ height, width }} />;
}
