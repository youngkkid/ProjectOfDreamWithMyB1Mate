export type HistoryEntry = {
  id: string;
  lessonId?: string;
  date: string;
  day?: string;
  kind: "client" | "lesson" | "payment" | "package" | "note";
  title: string;
  body: string;
  status?: string;
  amount?: string;
  detail?: string;
};
