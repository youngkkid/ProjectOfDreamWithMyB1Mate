"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "./ui";
import { useDemo } from "./store";
import { steps } from "./routes";
export default function Splash() {
  const { ready, profile } = useDemo(),
    router = useRouter();
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(
      () =>
        router.replace(
          profile.signed
            ? profile.complete
              ? "/home"
              : steps[profile.step]
            : "/login",
        ),
      1200,
    );
    return () => clearTimeout(timer);
  }, [ready, router, profile]);
  return (
    <main className="splash">
      <div className="splash-hints" aria-hidden="true">
        {[
          "10:00 · Маша Ковалёва",
          "+6 000 ₽ · оплата",
          "Пакет: осталось 3 из 8",
          "Илья подтвердил занятие",
        ].map((v) => (
          <span key={v}>{v}</span>
        ))}
      </div>
      <Brand animated />
      <p role="status">Собираем ваше расписание…</p>
      <small>Закрытая бета</small>
    </main>
  );
}
