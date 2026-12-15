import { Button } from "@/components/ui/button";

export function NotFreelancer({ onSignOut }: { onSignOut: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold">This app is for freelancers</h1>
      <p className="text-muted-foreground max-w-xs text-sm">
        Clients review tracked time in the work diary on the LanceVia website. Sign in with a
        freelancer account to track time.
      </p>
      <Button variant="outline" onClick={onSignOut}>
        Sign out
      </Button>
    </main>
  );
}
