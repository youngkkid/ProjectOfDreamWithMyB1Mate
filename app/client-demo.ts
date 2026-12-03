export type HistoryEntry = {
  id: string;
  date: string;
  day?: string;
  kind: "lesson" | "payment" | "package" | "note";
  title: string;
  body: string;
  status?: string;
  amount?: string;
  detail?: string;
};
