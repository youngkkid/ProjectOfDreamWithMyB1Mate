"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDemo } from "./store";
import { steps } from "./routes";
import { Auth } from "./auth";
import { Onboarding } from "./onboarding";
import { Workspace } from "./workspace";
import { Dashboard, Calendar } from "./schedule";
import { ClientCard } from "./client-card";
import { Brand } from "./ui";

export function PrototypeRoute({ path }: { path: string }) {
  const { ready, profile, records } = useDemo(),
    router = useRouter();
  const isAuth = /^\/(login|invite|auth)(\/|$)/.test(path),
    step = steps.indexOf(path);
  const redirect =
    !isAuth && !profile.signed
      ? "/login"
      : !isAuth && step < 0 && !profile.complete
        ? steps[profile.step]
        : null;
  useEffect(() => {
    if (ready && redirect) router.replace(redirect);
  }, [ready, redirect, router]);
  if (!ready || redirect)
    return (
      <main className="splash">
        <Brand />
        <p>Загрузка…</p>
      </main>
    );
  if (isAuth) return <Auth path={path} />;
  if (step >= 0) return <Onboarding step={step} />;
  const client = records.clients.find((c) => "/clients/" + c.id === path);
  return (
    <Workspace path={path}>
      {path === "/home" ? (
        <Dashboard />
      ) : path === "/calendar" ? (
        <Calendar />
      ) : client ? (
        <ClientCard key={client.id} client={client} />
      ) : (
        <section className="panel box">
          <h1>Клиенты</h1>
          {records.clients.length ? (
            records.clients.map((c) => (
              <Link className="list-link" href={"/clients/" + c.id} key={c.id}>
                {c.name} <span>Открыть карточку →</span>
              </Link>
            ))
          ) : (
            <p>
              Пока нет клиентов. <Link href="/home">На главную</Link>
            </p>
          )}
        </section>
      )}
    </Workspace>
  );
}
