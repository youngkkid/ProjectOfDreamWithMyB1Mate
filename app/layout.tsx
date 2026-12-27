import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./prototype.css";
import "./screens.css";
import "./final-polish.css";
import { DemoProvider } from "./store";
export const metadata: Metadata = {
  title: "Уклад · личный кабинет",
  description: "Ученики, расписание и оплаты — в одном окне.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <DemoProvider>{children}</DemoProvider>
      </body>
    </html>
  );
}
