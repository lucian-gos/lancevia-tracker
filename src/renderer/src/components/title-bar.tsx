export function TitleBar() {
  return (
    <header className="bg-card flex h-9 shrink-0 items-center gap-2 border-b px-3 select-none [-webkit-app-region:drag]">
      <img src="./icon.svg" alt="" className="size-5" />
      <span className="text-sm font-semibold">LanceVia Tracker</span>
    </header>
  );
}
