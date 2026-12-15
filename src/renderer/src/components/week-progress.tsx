import { Progress } from "@/components/ui/progress";
import { hoursAndMinutes } from "@/format";
import type { Contract } from "../../../shared/bridge";

export function WeekProgress({ contract }: { contract: Contract }) {
  const { weekMinutes, weeklyLimitHours } = contract;

  return (
    <div className="flex w-28 flex-col items-end gap-1">
      <span className="font-medium tabular-nums">{hoursAndMinutes(weekMinutes)}</span>
      {weeklyLimitHours === null ? (
        <span className="text-muted-foreground text-xs">No limit</span>
      ) : (
        <>
          <Progress
            className="w-full"
            aria-label="Hours used this week"
            value={Math.min(100, (weekMinutes / (weeklyLimitHours * 60)) * 100)}
          />
          <span className="text-muted-foreground text-xs">of {weeklyLimitHours}h</span>
        </>
      )}
    </div>
  );
}
