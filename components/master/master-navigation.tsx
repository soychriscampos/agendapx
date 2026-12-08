import Link from 'next/link'

type MasterSection = 'doctors' | 'survey' | 'demos'

const items: Array<{ id: MasterSection; href: string; label: string }> = [
  { id: 'doctors', href: '/master/doctors', label: 'Doctores' },
  { id: 'survey', href: '/master/encuesta', label: 'Encuesta' },
  { id: 'demos', href: '/master/demos', label: 'Demostraciones' },
]

export function MasterNavigation({ active }: { active: MasterSection }) {
  return (
    <nav aria-label="Secciones MASTER" className="mt-7 flex gap-1 overflow-x-auto border-b border-zinc-200 text-sm font-medium">
      {items.map((item) => {
        const isActive = item.id === active
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`shrink-0 border-b-2 px-4 py-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a] ${isActive ? 'border-zinc-900 text-zinc-950' : 'border-transparent text-zinc-600 hover:text-zinc-950'}`}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
