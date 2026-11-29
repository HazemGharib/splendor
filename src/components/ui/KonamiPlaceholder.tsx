/**
 * TODO(konami-visual): Replace this entire component with the approved
 * merchant / card-flip reveal. It exists only so the detection path has a
 * visible, easy-to-remove success signal during development.
 */
export function KonamiPlaceholder({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-[5.5rem] left-1/2 z-[60] -translate-x-1/2 sm:bottom-24"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-md border border-gilt/35 bg-raised/90 px-3 py-1.5 text-[11px] font-medium tracking-wide text-parch shadow-lg backdrop-blur-sm">
        {/* TODO(konami-visual): remove this copy with the placeholder */}
        Ledger sealed
      </div>
    </div>
  );
}
