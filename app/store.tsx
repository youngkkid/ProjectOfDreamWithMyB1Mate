"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
  type ReactNode,
} from "react";
import {
  emptyRecords,
  initialProfile,
  type Records,
  type Profile,
  type Client,
} from "./model";

type Session = { profile: Profile; records: Records };
const initial = { profile: initialProfile, records: emptyRecords };
const key = "uklad.ui.session.v1";
const Context = createContext<{
  session: Session;
  ready: boolean;
  update: Dispatch<SetStateAction<Session>>;
} | null>(null);
const subscribe = () => () => {};
function readSession(): Session {
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw);
        if (
          saved.profile &&
          ["clients", "lessons", "payments", "packages"].every((k) =>
            Array.isArray(saved.records?.[k]),
          )
        )
          return saved;
      }
    } catch {
      /* Storage is optional for the demo. */
    }
  }
  return initial;
}
export function DemoProvider({ children, preview }: { children: ReactNode; preview?: Session }) {
  const [session, update] = useState<Session>(()=>preview ?? readSession());
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  useEffect(() => {
    if (ready && !preview) {
      try {
        sessionStorage.setItem(key, JSON.stringify(session));
      } catch {
        /* In-memory mode. */
      }
    }
  }, [session, ready, preview]);
  return (
    <Context.Provider value={{ session, update, ready }}>
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const context = useContext(Context);
  if (!context) throw Error("DemoProvider is required");
  const { session, update, ready } = context;
  function profile(patch: Partial<Profile>) {
    update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  }
  function change(fn: (records: Records) => Records) {
    update((s) => ({ ...s, records: fn(s.records) }));
  }
  return {
    ...session,
    ready,
    setProfile: profile,
    change,
  };
}
export function useClientField<K extends keyof Client>(
  client: Client,
  key: K,
): [Client[K], Dispatch<SetStateAction<Client[K]>>] {
  const { change } = useDemo();
  return [
    client[key],
    (value) =>
      change((d) => ({
        ...d,
        clients: d.clients.map((c) =>
          c.id !== client.id
            ? c
            : {
                ...c,
                [key]:
                  typeof value === "function"
                    ? (value as (old: Client[K]) => Client[K])(c[key])
                    : value,
              },
        ),
      })),
  ];
}
