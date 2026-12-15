import { useCallback, useEffect, useState } from "react";
import { TitleBar } from "@/components/title-bar";
import { NotFreelancer } from "@/screens/not-freelancer";
import { SignIn } from "@/screens/sign-in";
import { Workspace } from "@/screens/workspace";
import type { Session } from "../../shared/bridge";

export function App() {
  const [session, setSession] = useState<Session | null>(null);

  const reloadSession = useCallback(() => {
    void window.tracker.getSession().then(setSession);
  }, []);

  useEffect(reloadSession, [reloadSession]);

  async function signOut() {
    setSession(await window.tracker.signOut());
  }

  return (
    <div className="flex h-screen flex-col">
      <TitleBar />
      {session?.signedIn === false && <SignIn onSignedIn={setSession} />}
      {session?.signedIn && !session.freelancer && <NotFreelancer onSignOut={signOut} />}
      {session?.signedIn && session.freelancer && (
        <Workspace name={session.name} onError={reloadSession} onSignOut={signOut} />
      )}
    </div>
  );
}
