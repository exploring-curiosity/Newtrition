import { Logo } from "@/components/logo";

export function AppHeader() {
  return (
    <header className="flex items-end justify-between border-b border-border pb-5">
      <div>
        <Logo />
        <p className="mt-1 text-[13px] text-tertiary">
          Research you can actually use
        </p>
      </div>
      <span className="mb-1 text-[11px] font-medium uppercase tracking-widest text-tertiary">
        PubMed&thinsp;/&thinsp;Daily
      </span>
    </header>
  );
}
