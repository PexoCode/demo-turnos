export function DemoBanner() {
  return (
    <div className="no-print bg-tinta text-xs text-white/90 sm:text-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center">
        <span className="rounded bg-senal px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-white">
          Proyecto demo
        </span>
        <span>
          Negocio y datos ficticios.<span className="hidden sm:inline"> Podés reservar y probar todo: se reinicia cada noche.</span>
        </span>
        <a href="https://pexouy.com" className="font-medium text-senal-claro underline-offset-2 hover:underline">
          Hecho por Pexo →
        </a>
      </div>
    </div>
  );
}
