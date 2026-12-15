import { Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CapturePreview } from "../../../shared/bridge";

type Props = {
  capture: CapturePreview | null;
  onOpenWorkDiary: () => void;
};

export function LatestCapture({ capture, onOpenWorkDiary }: Props) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Latest screen capture</h2>
        <Button variant="link" className="h-auto px-0" onClick={onOpenWorkDiary}>
          View work diary
        </Button>
      </div>
      {capture ? (
        <figure className="flex flex-col gap-1">
          <img
            src={capture.dataUrl}
            alt="Latest screen capture"
            className="w-full rounded-md border"
          />
          <figcaption className="text-muted-foreground text-xs">
            Captured at {new Date(capture.capturedAt).toLocaleTimeString()}
          </figcaption>
        </figure>
      ) : (
        <div className="bg-card text-muted-foreground flex aspect-video flex-col items-center justify-center gap-2 rounded-md border">
          <Image className="size-8" aria-hidden />
          <p className="text-sm">No captures yet</p>
        </div>
      )}
    </section>
  );
}
