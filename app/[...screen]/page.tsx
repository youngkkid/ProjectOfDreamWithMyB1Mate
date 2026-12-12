import { notFound } from "next/navigation";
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
  ...steps,
];
export default async function Page({
  params,
}: {
  params: Promise<{ screen: string[] }>;
}) {
  const { screen } = await params;
  const path = "/" + screen.join("/");
  if (
    !known.includes(path) &&
    !(screen.length === 2 && screen[0] === "clients")
  )
    notFound();
  return <PrototypeRoute path={path} />;
}
