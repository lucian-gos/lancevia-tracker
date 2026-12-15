import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Session } from "../../../shared/bridge";

export function SignIn({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setWaiting(true);
    setFailed(false);
    try {
      const session = await window.tracker.signIn();
      if (session.signedIn) onSignedIn(session);
    } catch {
      setFailed(true);
      setWaiting(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="mb-2 flex flex-col items-center gap-2">
        <img src="./logo.svg" alt="LanceVia" className="h-12" />
        <span className="text-muted-foreground text-sm">Time Tracker</span>
      </h1>
      <Button size="lg" onClick={signIn}>
        {waiting ? "Open the browser again" : "Sign in"}
      </Button>
      {waiting && (
        <p className="text-muted-foreground text-sm">Finish signing in in your browser.</p>
      )}
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          Sign-in failed. Check your connection and try again.
        </p>
      )}
    </main>
  );
}
