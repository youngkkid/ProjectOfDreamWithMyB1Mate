import { notFound, redirect } from "next/navigation";
import { PrototypeRoute } from "../prototype-route";
import { steps } from "../routes";
const known = [
  "/login",
  "/login/sent",
  "/auth/verify",
  "/invite/demo",
  "/invite/expired",
  "/beta",
  "/beta/sent",
  "/home",
  "/calendar",
  "/clients",
  "/profile",
  "/services",
  "/messages",
  "/settings/profile",
  "/settings/notifications",
  "/demo/telegram",
  "/demo/states",
  "/demo/admin/testers",
  "/demo/admin/requests",
  "/payments/debtors",
  "/payments/list",
  "/payments/summary",
  ...steps,
];
export default async function Page({
  params,
}: {
  params: Promise<{ screen: string[] }>;
}) {
  const { screen } = await params;
  const path = "/" + screen.join("/");
  if (path === "/payments") redirect("/payments/list");
  if (
    !known.includes(path) &&
    !(screen.length === 2 && screen[0] === "clients")
  )
    notFound();
  return <PrototypeRoute path={path} />;
}
