import { notFound } from "next/navigation";
import { PrototypeRoute } from "../prototype-route";
import { steps } from "../routes";
import { serverEnabled } from "../../server/config";
import { LivePage } from "../live-pages";
const known = [
  "/login",
  "/login/sent",
  "/auth/verify",
  "/invite/demo",
  "/invite/expired",
  "/home",
  "/calendar",
  "/clients",
  ...steps,
];
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ screen: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { screen } = await params;
  if (serverEnabled())
    return <LivePage screen={screen} search={await searchParams} />;
  const path = "/" + screen.join("/");
  if (
    !known.includes(path) &&
    !(screen.length === 2 && screen[0] === "clients")
  )
    notFound();
  return <PrototypeRoute path={path} />;
}
