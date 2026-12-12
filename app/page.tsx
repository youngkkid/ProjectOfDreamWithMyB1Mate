"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SplashScreen } from "./ui";
import { useDemo } from "./store";
import { steps } from "./routes";

// The splash stays long enough for two cycles of the mark animation (D5.1),
// then fades out before the next screen.
const MIN_SPLASH = 2000;
const LEAVE = 240;

export default function Splash() {
  const { ready, profile } = useDemo(),
    router = useRouter(),
    started = useRef(0),
    [leaving, setLeaving] = useState(false);
  useEffect(() => {
    started.current = performance.now();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const target = profile.signed
      ? profile.complete
        ? "/home"
        : steps[profile.step]
      : "/login";
    const wait = Math.max(0, MIN_SPLASH - (performance.now() - started.current));
    const leave = setTimeout(() => setLeaving(true), wait);
    const go = setTimeout(() => router.replace(target), wait + LEAVE);
    return () => {
      clearTimeout(leave);
      clearTimeout(go);
    };
  }, [ready, router, profile]);
  return <SplashScreen leaving={leaving} />;
}
