import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./prototype.css";
import { DemoProvider } from "./store";
import { serverEnabled } from "../server/config";
export const metadata: Metadata = {
  title: "Уклад · личный кабинет",
  description: "Ученики, расписание и оплаты — в одном окне.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        {serverEnabled() ? children : <DemoProvider>{children}</DemoProvider>}
      </body>
    </html>
  );
}
