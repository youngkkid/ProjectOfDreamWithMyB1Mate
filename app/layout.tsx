import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./prototype.css";
import "./screens.css";
import "./final-polish.css";
import "./payments.css";
import "./calendar.css";
import "./students.css";
import "./field-typography.css";
import "./lesson-review.css";
import "./field-surfaces.css";
import "./services.css";
import "./messages.css";
import "./review.css";
import "./first-run.css";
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
