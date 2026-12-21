import Link from "next/link";
import { Search } from "lucide-react";

export function MissingPage() {
  return (
    <section className="mc-empty-state mc-missing-page">
      <Search size={24} aria-hidden="true" />
      <h1>Такой страницы нет</h1>
      <p>Возможно, ученика удалили или ссылка устарела.</p>
      <Link href="/home" className="mc-btn mc-btn-dark">На главную</Link>
    </section>
  );
}
