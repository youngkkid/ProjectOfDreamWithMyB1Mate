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
import { PaymentsPage } from "./payments-page";
import { ProfilePage } from "./profile-page";
import { SettingsPage } from "./settings-page";
import { ServicesPage } from "./services-page";
import { MessagesPage } from "./messages-page";
import { TelegramDemo } from "./telegram-preview";
import { OperatorPreview } from "./operator-preview";
import { MissingPage } from "./missing-page";
import { StateCatalogue } from "./state-catalogue";
import { SplashScreen } from "./ui";

export function PrototypeRoute({ path }: { path: string }) {
  const { ready, profile, records, setProfile } = useDemo(),
    router = useRouter();
  const isAuth = /^\/(login|invite|auth|beta)(\/|$)/.test(path),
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
      <SplashScreen status="Загрузка…" />
    );
  if (isAuth) return <Auth path={path} />;
  if (step >= 0) return <Onboarding step={step} />;
  function signOut() {
    setProfile({ signed: false, sentAt: 0 });
    router.replace("/login");
  }
  if (path.startsWith("/demo/admin/")) {
    return <main className="mc-p0-operator"><OperatorPreview requests={path.endsWith("/requests")} /></main>;
  }
  const client = records.clients.find((c) => "/clients/" + c.id === path);
  return (
    <Workspace path={path} signOut={signOut}>
      {path === "/home" ? (
        <Dashboard />
      ) : path === "/calendar" ? (
        <Calendar />
      ) : path.startsWith("/payments/") ? (
        <PaymentsPage path={path} />
      ) : path === "/services" ? (
        <ServicesPage />
      ) : path === "/messages" ? (
        <MessagesPage />
      ) : path.startsWith("/settings/") ? (
        <SettingsPage key={path} notifications={path.endsWith("/notifications")} />
      ) : path === "/demo/telegram" ? (
        <TelegramDemo />
      ) : path === "/demo/states" ? (
        <StateCatalogue />
      ) : path === "/profile" ? (
        <ProfilePage profile={profile} signOut={signOut} />
      ) : client ? (
        <ClientCard key={client.id} client={client} />
      ) : path === "/clients" ? (
        <ClientList />
      ) : (
        <MissingPage />
      )}
    </Workspace>
  );
}
