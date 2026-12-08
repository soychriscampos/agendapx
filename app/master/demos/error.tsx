'use client'

export default function MasterDemosError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="min-h-[50vh] bg-zinc-50 px-5 py-16 text-zinc-900 sm:px-8">
      <section role="alert" className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="text-lg font-semibold">No se pudieron cargar las demostraciones</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">Revisa tu conexión e inténtalo otra vez. Si el problema continúa, contacta al equipo técnico.</p>
        <button type="button" onClick={() => reset()} className="mt-5 min-h-10 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a]">
          Reintentar
        </button>
      </section>
    </main>
  )
}
