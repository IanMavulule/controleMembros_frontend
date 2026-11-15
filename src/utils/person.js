export function emptyPersonForm() {
  return {
    name: '',
    surname: '',
    phone: '',
    gender: '',
    class_group_id: null,
    location_id: null,
  }
}

/** Preenche o formulário com os dados de uma pessoa vinda da API. */
export function personToForm(person) {
  return {
    name: person.name,
    surname: person.surname,
    phone: person.phone,
    gender: person.gender,
    class_group_id: person.class_group_id ?? null,
    location_id: person.location?.id ?? null,
  }
}
