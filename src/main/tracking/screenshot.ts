import { desktopCapturer, screen } from "electron";

const MAX_WIDTH = 1920;

export async function captureScreen() {
  const display = screen.getPrimaryDisplay();
  const width = display.size.width * display.scaleFactor;
  const height = display.size.height * display.scaleFactor;
  const scale = Math.min(1, MAX_WIDTH / width);
  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: Math.round(width * scale), height: Math.round(height * scale) },
  });
  const source = sources.find((item) => item.display_id === String(display.id)) ?? sources[0];
  if (!source || source.thumbnail.isEmpty()) throw new Error("The screen could not be captured");
  return source.thumbnail;
}
