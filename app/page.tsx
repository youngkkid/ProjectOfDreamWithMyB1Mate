import { redirect } from "next/navigation";
import { serverEnabled } from "../server/config";
import { currentAccount } from "./live-pages";
import { stepPath } from "../server/validation";
import Splash from "./demo-splash";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!serverEnabled()) return <Splash />;
  const account = await currentAccount();
  redirect(account ? stepPath(account.onboarding_step) : "/login");
}
