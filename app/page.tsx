"use client";

import { useEffect, useState } from "react";
import ProfileTile from "@/components/ProfileTile";
import CalendarTile from "@/components/CalendarTile";
import HabitsTile from "@/components/HabitsTile";
import FunTile from "@/components/FunTile";
import NewsTile from "@/components/NewsTile";
import { formatHuman, todayKey, weekdayOf } from "@/lib/dates";

export default function Home() {
  // Состояние живёт в localStorage (client-side) — до mount показываем скелетоны,
  // чтобы избежать mismatch при гидратации.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const today = todayKey();

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">☉</div>
          <div>
            <h1>Мой День</h1>
            <p>личный календарь, привычки и новости</p>
          </div>
        </div>
        <div className="topbar-date">
          сегодня: {formatHuman(today)} ({weekdayOf(today)})
        </div>
      </header>

      <main className="grid">
        {mounted ? (
          <>
            <ProfileTile />
            <CalendarTile />
            <FunTile />
            <HabitsTile />
            <NewsTile />
          </>
        ) : (
          <>
            <div className="tile tile--violet" style={{ gridColumn: "span 4" }}>
              <div className="skeleton" style={{ height: 200 }} />
            </div>
            <div className="tile tile--cyan" style={{ gridColumn: "span 4" }}>
              <div className="skeleton" style={{ height: 200 }} />
            </div>
            <div className="tile tile--pink" style={{ gridColumn: "span 4" }}>
              <div className="skeleton" style={{ height: 200 }} />
            </div>
            <div className="tile tile--green" style={{ gridColumn: "span 5" }}>
              <div className="skeleton" style={{ height: 200 }} />
            </div>
            <div className="tile tile--amber" style={{ gridColumn: "span 7" }}>
              <div className="skeleton" style={{ height: 200 }} />
            </div>
          </>
        )}
      </main>

      <footer className="footnote">
        <span className="fun-note">✦ Развлекательные элементы:</span> гороскоп, карты Таро и «установка дня» —
        сгенерированы для развлечений и не являются предсказаниями.{" "}
        <b>Новости — реальные статьи</b> из публичных RSS-лент источников.
      </footer>
    </div>
  );
}
