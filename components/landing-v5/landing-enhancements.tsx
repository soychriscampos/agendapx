'use client'

import { useEffect, useRef } from 'react'

export default function LandingEnhancements() {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const handleDemoClick = (event: MouseEvent) => {
      const trigger = event.target instanceof Element ? event.target.closest('[data-demo]') : null
      if (!trigger) return
      event.preventDefault()
      if (!dialogRef.current?.open) dialogRef.current?.showModal()
    }

    document.addEventListener('click', handleDemoClick)
    return () => {
      document.removeEventListener('click', handleDemoClick)
    }
  }, [])

  return (
    <dialog ref={dialogRef} onClick={(event) => { if (event.target === event.currentTarget) dialogRef.current?.close() }}>
      <div className="dialog-inner">
        <form method="dialog"><button className="close" aria-label="Cerrar">×</button></form>
        <h2>Agenda tu demo</h2>
        <p>El proceso de agenda de demostraciones aún está por definir. Esta referencia no registra solicitudes.</p>
        <form method="dialog"><button className="btn rounded-lg bg-zinc-900 text-sm font-medium text-white">Cerrar</button></form>
      </div>
    </dialog>
  )
}
