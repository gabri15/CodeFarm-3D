import type { Recurso } from '../sim/arbol.ts'

const Trazo = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
)
const Relleno = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={d} /></svg>

export const Icono = {
  play: <Relleno d="M7 4.6v14.8a.8.8 0 0 0 1.2.7l12-7.4a.8.8 0 0 0 0-1.4l-12-7.4a.8.8 0 0 0-1.2.7z" />,
  paso: <Trazo d="M7 4.6v14.8l12.5-7.4z" />,
  pausa: <Relleno d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z" />,
  alto: <Relleno d="M5.5 5.5h13v13h-13z" />,
  plegar: <Trazo d="M5 12h14" />,
  desplegar: <Trazo d="M6 6h12v12H6z" />,
  cerrar: <Trazo d="M6 6l12 12M18 6L6 18" />,
  atras: <Trazo d="M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 8h-3" />,
}

/** Iconos de recursos: planos, dos tonos. */
export function IconoRecurso({ r }: { r: Recurso }) {
  return (
    <svg viewBox="0 0 32 32" className="icono-recurso" aria-hidden>
      {r === 'trigo' && (
        <>
          <path d="M16 30V12" stroke="#a87b26" strokeWidth="2.2" />
          <path d="M16 2c2.6 2.6 2.6 5.4 0 8-2.6-2.6-2.6-5.4 0-8zM15 13c-4.2-.2-6.4-2.3-6.6-6 4.3.1 6.5 2.1 6.6 6zM17 13c4.2-.2 6.4-2.3 6.6-6-4.3.1-6.5 2.1-6.6 6zM15 20c-4.2-.2-6.4-2.3-6.6-6 4.3.1 6.5 2.1 6.6 6zM17 20c4.2-.2 6.4-2.3 6.6-6-4.3.1-6.5 2.1-6.6 6z" fill="#e0a92f" />
        </>
      )}
      {r === 'fruta' && (
        <>
          <path d="M16 10c-3-2.5-10-1.8-10 6.5C6 24 11 29 13.5 29c1.2 0 1.5-.6 2.5-.6s1.3.6 2.5.6C21 29 26 24 26 16.5c0-8.3-7-9-10-6.5z" fill="#c8362a" />
          <path d="M16 10c0-3 1-5.5 3-7" stroke="#6d4a2c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M18 7c1.5-3 4.5-3.8 7.5-3-1 3-4 4.3-7.5 3z" fill="#5f8f42" />
        </>
      )}
      {r === 'maiz' && (
        <>
          <path d="M16 2c4.2 3 5.6 8 5.6 13S19.5 27 16 28.5C12.5 27 10.4 20 10.4 15S11.8 5 16 2z" fill="#eeb62c" />
          <path d="M16 4v23M12.3 9h7.4M11 14h10M11 19h10M12.5 24h7" stroke="#c68a12" strokeWidth="1.1" />
          <path d="M16 30.5C9 29 6 23 6.5 14c4.5 2.5 8 8 9.5 16.5C17.5 22 21 16.5 25.5 14 26 23 23 29 16 30.5z" fill="#5d9440" />
        </>
      )}
      {r === 'azafran' && (
        <>
          <path d="M16 30V18" stroke="#6f9a48" strokeWidth="2.2" />
          <path d="M16 21C9 19 6 13 7 5c4 1.5 6.5 4 7.5 7.5C14.5 9 15 6 16 3c1 3 1.5 6 1.5 9.5C18.5 9 21 6.5 25 5c1 8-2 14-9 16z" fill="#8a5cc9" />
          <path d="M16 19l-3-7M16 19V9.5M16 19l3-7" stroke="#e2532b" strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}
