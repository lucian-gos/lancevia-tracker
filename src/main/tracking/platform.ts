export function canTrack(platform: NodeJS.Platform, env: NodeJS.ProcessEnv) {
  if (platform === "win32") return true;
  return platform === "linux" && env.XDG_SESSION_TYPE !== "wayland" && !env.WAYLAND_DISPLAY;
}
