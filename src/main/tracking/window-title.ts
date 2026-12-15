import { WINDOW_TITLE_MAX_LENGTH } from "../../shared/limits";

export async function activeWindowTitle(): Promise<string | null> {
  try {
    const { activeWindow } = await import("get-windows");
    const active = await activeWindow();
    const title = active?.title || active?.owner.name;
    return title ? title.slice(0, WINDOW_TITLE_MAX_LENGTH) : null;
  } catch {
    return null;
  }
}
