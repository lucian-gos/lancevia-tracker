const HALF_DATE_RESOLUTION_MS = 500;

export function createClock() {
  let offset = 0;

  return {
    now: () => Date.now() + offset,
    observe(dateHeader: string | null) {
      const server = Date.parse(dateHeader ?? "");
      if (!Number.isNaN(server)) offset = server + HALF_DATE_RESOLUTION_MS - Date.now();
    },
  };
}
