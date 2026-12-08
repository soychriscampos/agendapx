'use client'

import { useActionState, type ReactNode } from 'react'

import type { DemoActionState } from '@/app/master/demos/actions'

type DemoServerAction = (state: DemoActionState, formData: FormData) => Promise<DemoActionState>

export function DemoActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = 'Guardando…',
  buttonClassName = 'bg-zinc-900 text-white hover:bg-zinc-700 disabled:bg-zinc-400',
  className = 'space-y-3',
}: {
  action: DemoServerAction
  children: ReactNode
  submitLabel: string
  pendingLabel?: string
  buttonClassName?: string
  className?: string
}) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className={className}>
      {children}
      {state.error ? <p className="text-sm text-red-700" role="alert">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-emerald-700" role="status">{state.success}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex min-h-10 items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17779a] disabled:cursor-wait ${buttonClassName}`}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  )
}
