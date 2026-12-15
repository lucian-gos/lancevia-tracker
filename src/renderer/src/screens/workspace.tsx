import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ContractList } from "@/screens/contract-list";
import { ContractTracking } from "@/screens/contract-tracking";
import type { CapturePreview, Contract, Tracking } from "../../../shared/bridge";

type Props = {
  name: string;
  onError: () => void;
  onSignOut: () => void;
};

export function Workspace({ name, onError, onSignOut }: Props) {
  const [selected, setSelected] = useState<Contract | null>(null);
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [trackable, setTrackable] = useState(true);
  const [capture, setCapture] = useState<CapturePreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    void window.tracker.getTracking().then(setTracking);
    void window.tracker.canTrack().then(setTrackable);
    void window.tracker.getLatestCapture().then(setCapture);
    return window.tracker.onCapture(setCapture);
  }, []);

  useEffect(
    () =>
      window.tracker.onReport((report) => {
        setTracking(report.tracking);
        setProblem(report.problem);
        setSelected((contract) =>
          contract?.id === report.contractId ? { ...contract, ...report.totals } : contract
        );
        if (report.problem) onError();
      }),
    [onError]
  );

  function changeMemo(contractId: string, memo: string) {
    setMemos((all) => ({ ...all, [contractId]: memo }));
    void window.tracker.setMemo(contractId, memo);
  }

  return (
    <>
      <main className="flex-1 overflow-y-auto">
        {problem && (
          <p role="alert" className="bg-card text-destructive border-b px-6 py-2 text-sm">
            {problem}
          </p>
        )}
        {selected ? (
          <ContractTracking
            contract={selected}
            tracking={tracking}
            memo={memos[selected.id] ?? ""}
            trackable={trackable}
            capture={capture}
            onMemoChange={(memo) => changeMemo(selected.id, memo)}
            onTrackingChange={setTracking}
            onBack={() => setSelected(null)}
          />
        ) : (
          <ContractList
            recordingId={tracking?.contractId}
            onSelect={setSelected}
            onError={onError}
          />
        )}
      </main>
      <footer className="bg-card flex items-center justify-between border-t px-6 py-3 text-sm">
        <span>{name}</span>
        <Button variant="link" className="px-0" onClick={onSignOut}>
          Sign out
        </Button>
      </footer>
    </>
  );
}
