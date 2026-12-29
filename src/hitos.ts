export const HITOS = {
  ejecuta: { titulo: 'Sale con código 0', como: 'Ejecuta un programa que termine sin errores.' },
  desatendido: { titulo: 'Desatendido', como: 'Mantén un programa 200 ciclos en marcha.' },
  depurado: { titulo: 'Depurado', como: 'Corrige un programa que había fallado.' },
  campo: { titulo: 'Terreno completo', como: 'Ten sembradas a la vez todas las celdas, con 5 × 5 o más.' },
  mil: { titulo: 'Mil unidades', como: 'Recolecta 1.000 unidades en total.' },
  fertil: { titulo: 'Suelo fértil', como: 'Recolecta un frutal en suelo fértil.' },
  bloque: { titulo: 'Polinización cruzada', como: 'Recolecta un maíz con sus cuatro vecinos maduros.' },
  flor: { titulo: 'A tiempo', como: 'Recolecta azafrán en flor.' },
  modular: { titulo: 'Separación de responsabilidades', como: 'Importa un archivo tuyo desde otro.' },
  maximo: { titulo: 'Escala', como: 'Lleva el terreno a 10 × 10.' },
  completo: { titulo: 'Sin restricciones', como: 'Desbloquea Python completo.' },
} satisfies Record<string, { titulo: string; como: string }>
export type Hito = keyof typeof HITOS
