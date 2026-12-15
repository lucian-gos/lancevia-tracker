import { useEffect, useState } from "react";
import { sessionLength } from "@/format";
import { MINUTE_MS } from "../../../shared/time";

export function SessionTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(startedAt);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  return <>{sessionLength(Math.floor(Math.max(0, now - startedAt) / MINUTE_MS))}</>;
}
