export function humanizeError(err: any): string {
  const raw = err?.response?.data?.message || err?.message || err
  const text = Array.isArray(raw) ? raw.join(', ') : String(raw || '')
  const lower = text.toLowerCase()

  if (lower.includes('table capacity exceeded')) return 'Capacidad de la mesa insuficiente.'
  if (lower.includes('table already reserved in that time range')) return 'La mesa ya está reservada en ese horario.'
  if (lower.includes('reservation outside working hours')) return 'La reserva está fuera del horario laboral.'
  if (lower.includes('invalid credentials')) return 'Credenciales inválidas.'
  if (lower.includes('client does not exist')) return 'El cliente no existe.'
  if (lower.includes('table does not exist')) return 'La mesa no existe.'

  if (lower.includes('should not be empty')) return 'Por favor completa los campos requeridos.'
  if (lower.includes('must be an email')) return 'Ingresa un correo electrónico válido.'
  if (lower.includes('must be a string')) return 'Formato inválido (se esperaba texto).'
  if (lower.includes('must be an integer number')) return 'Formato inválido (se esperaba un número entero).'

  return text || 'Ocurrió un error. Inténtalo nuevamente.'
}
