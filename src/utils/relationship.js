/** Tipos de relacionamento, com os textos usados nos ecrãs. "status" e "phrase" dependem do género da pessoa. */
export const relationshipTypes = [
  {
    value: 'wedding',
    label: 'Casados',
    tone: 'green',
    dateLabel: 'Data do casamento',
    status: { male: 'Casado', female: 'Casada' },
    phrase: { male: 'Casado com', female: 'Casada com' },
  },
  {
    value: 'engagement',
    label: 'Noivos',
    tone: 'yellow',
    dateLabel: 'Data do noivado',
    status: { male: 'Noivo', female: 'Noiva' },
    phrase: { male: 'Noivo de', female: 'Noiva de' },
  },
  {
    value: 'cohabitation',
    label: 'Maritalmente',
    tone: 'blue',
    dateLabel: 'Vivem juntos desde',
    status: { male: 'Maritalmente', female: 'Maritalmente' },
    phrase: { male: 'Vive maritalmente com', female: 'Vive maritalmente com' },
  },
]

export function relationshipType(value) {
  return relationshipTypes.find((type) => type.value === value) ?? relationshipTypes[0]
}

/** "Casado com", "Noiva de", "Vive maritalmente com" */
export function relationshipPhrase(type, gender) {
  return relationshipType(type).phrase[gender] ?? ''
}
