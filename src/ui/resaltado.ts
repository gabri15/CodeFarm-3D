import { tagHighlighter, tags as t } from '@lezer/highlight'

/** Clases de color del código, en el editor y en la documentación. Los colores están en tema.css. */
export const colores = tagHighlighter([
  { tag: [t.keyword, t.operatorKeyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], class: 'tk-clave' },
  { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], class: 'tk-orden' },
  { tag: [t.number, t.bool, t.null], class: 'tk-numero' },
  { tag: t.string, class: 'tk-texto' },
  { tag: t.comment, class: 'tk-nota' },
])
