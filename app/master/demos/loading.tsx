export default function MasterDemosLoading() {
  return (
    <main aria-busy="true" className="min-h-screen bg-zinc-50 px-5 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-[1500px] animate-pulse">
        <div className="h-4 w-36 rounded bg-zinc-200" />
        <div className="mt-3 h-9 w-64 rounded bg-zinc-200" />
        <div className="mt-3 h-4 max-w-xl rounded bg-zinc-200" />
        <div className="mt-7 h-12 rounded-lg bg-zinc-200" />
        <div className="mt-7 grid gap-5 xl:grid-cols-2">
          <div className="h-[390px] rounded-xl bg-zinc-200" />
          <div className="h-[390px] rounded-xl bg-zinc-200" />
        </div>
        <div className="mt-6 h-80 rounded-xl bg-zinc-200" />
      </div>
      <span className="sr-only">Cargando las demostraciones comerciales…</span>
    </main>
  )
}
