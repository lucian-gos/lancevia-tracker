import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WeekProgress } from "@/components/week-progress";
import type { Contract } from "../../../shared/bridge";

type Props = {
  recordingId?: string;
  onSelect: (contract: Contract) => void;
  onError: () => void;
};

export function ContractList({ recordingId, onSelect, onError }: Props) {
  const [search, setSearch] = useState("");
  const [contracts, setContracts] = useState<Contract[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let stale = false;
    window.tracker.listContracts(search).then(
      (found) => {
        if (stale) return;
        setContracts(found);
        setFailed(false);
      },
      () => {
        if (stale) return;
        setFailed(true);
        onError();
      }
    );
    return () => {
      stale = true;
    };
  }, [search, attempt, onError]);

  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <div className="flex gap-2">
        <Input
          type="search"
          aria-label="Search contracts"
          placeholder="Search contracts"
          startIcon={<Search />}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Button variant="outline" size="icon-lg" aria-label="Refresh" onClick={reload}>
          <RefreshCw />
        </Button>
      </div>
      <div className="text-muted-foreground flex justify-between border-b pb-2 text-sm">
        <span>Contract</span>
        <span>Hours this week</span>
      </div>
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          Could not load your contracts.
        </p>
      )}
      {contracts?.length === 0 && (
        <p className="text-muted-foreground text-center text-sm">No active hourly contracts.</p>
      )}
      <ul className="-mx-6 divide-y">
        {contracts?.map((contract) => (
          <li key={contract.id}>
            <button
              type="button"
              className="hover:bg-muted flex w-full items-start justify-between gap-3 px-6 py-3 text-left"
              onClick={() => onSelect(contract)}
            >
              <span>
                <span className="text-primary block font-medium">{contract.title}</span>
                {contract.id === recordingId && (
                  <span className="text-destructive text-xs font-medium">Recording</span>
                )}
              </span>
              <WeekProgress contract={contract} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
