"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ClientList } from "./client-list";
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
        <ClientList missing={path !== "/clients"} />
      )}
    </Workspace>
  );
}
