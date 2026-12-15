import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { LatestCapture } from "@/components/latest-capture";
import { SessionTimer } from "@/components/session-timer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { hoursAndMinutes, sessionLength } from "@/format";
import type { CapturePreview, Contract, Tracking } from "../../../shared/bridge";
import { MEMO_MAX_LENGTH } from "../../../shared/limits";

type Props = {
  contract: Contract;
  tracking: Tracking | null;
  memo: string;
  trackable: boolean;
  capture: CapturePreview | null;
  onMemoChange: (memo: string) => void;
  onTrackingChange: (tracking: Tracking | null) => void;
  onBack: () => void;
};

export function ContractTracking({
  contract,
  tracking,
  memo,
  trackable,
  capture,
  onMemoChange,
  onTrackingChange,
  onBack,
}: Props) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = tracking?.contractId === contract.id ? tracking : null;
  const { todayMinutes, weekMinutes, weeklyLimitHours } = contract;

  async function toggle(on: boolean) {
    setPending(true);
    setFailed(false);
    try {
      onTrackingChange(
        await (on ? window.tracker.startTracking(contract.id) : window.tracker.stopTracking())
      );
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <header className="flex items-center gap-2 border-b py-4 pr-6 pl-3">
        <Button
          variant="ghost"
          size="icon"
          className="text-primary"
          aria-label="Back to contracts"
          onClick={onBack}
        >
          <ChevronLeft className="size-6" />
        </Button>
        <h1 className="line-clamp-2 font-semibold">{contract.title}</h1>
      </header>

      <div className="flex flex-col gap-5 px-6 py-5">
        <section className="flex items-center justify-between">
          <div>
            <p className="text-4xl tabular-nums">
              {current ? <SessionTimer startedAt={current.startedAt} /> : sessionLength(0)}
            </p>
            <p className="text-muted-foreground text-sm">Current session</p>
          </div>
          <label className="flex flex-col items-center gap-1 text-xs font-medium">
            <Switch
              checked={current !== null}
              disabled={pending || !trackable}
              onCheckedChange={toggle}
            />
            {current ? <span className="text-destructive">Recording</span> : "Off"}
          </label>
        </section>

        {!trackable && (
          <p role="alert" className="text-destructive text-sm">
            Tracking needs Windows or an X11 session. On Ubuntu, sign in with &quot;Ubuntu on
            Xorg&quot;.
          </p>
        )}

        {failed && (
          <p role="alert" className="text-destructive text-sm">
            Could not start tracking. Check your connection.
          </p>
        )}

        <section className="flex justify-between tabular-nums">
          <div>
            <p>{hoursAndMinutes(todayMinutes)} hrs</p>
            <p className="text-muted-foreground text-sm">Today (UTC)</p>
          </div>
          <div className="text-right">
            <p>
              {hoursAndMinutes(weekMinutes)}
              {weeklyLimitHours === null ? " hrs" : ` of ${weeklyLimitHours}hrs`}
            </p>
            <p className="text-muted-foreground text-sm">This week (UTC)</p>
          </div>
        </section>

        <label className="flex flex-col gap-2 text-sm font-medium">
          Memo
          <Input
            placeholder="What are you working on?"
            maxLength={MEMO_MAX_LENGTH}
            value={memo}
            onChange={(event) => onMemoChange(event.target.value)}
          />
        </label>

        <LatestCapture
          capture={capture?.contractId === contract.id ? capture : null}
          onOpenWorkDiary={() => window.tracker.openWorkDiary(contract.id)}
        />
      </div>
    </div>
  );
}
