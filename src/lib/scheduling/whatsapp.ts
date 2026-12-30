export function buildWhatsAppBookingLink(params: {
  phone: string
  businessName: string
  serviceName: string
  professionalName: string
  date: string
  startTime: string
  customerName: string
  customTemplate?: string
}): string | null {
  const digits = params.phone.replace(/\D/g, '')
  if (digits.length < 10) return null

  const normalizedPhone = digits.startsWith('55') ? digits : `55${digits}`
  const [year, month, day] = params.date.split('-')
  const formattedDate =
    year && month && day ? `${day}/${month}/${year}` : params.date

  const defaultMessage = `Olá, ${params.businessName}! Acabei de agendar *${params.serviceName}* com *${params.professionalName}* para o dia *${formattedDate}* às *${params.startTime}* (Nome: ${params.customerName}).`

  const message = params.customTemplate?.trim()
    ? params.customTemplate
        .replaceAll('{empresa}', params.businessName)
        .replaceAll('{servico}', params.serviceName)
        .replaceAll('{profissional}', params.professionalName)
        .replaceAll('{data}', formattedDate)
        .replaceAll('{horario}', params.startTime)
        .replaceAll('{cliente}', params.customerName)
    : defaultMessage

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`
}

export function buildOwnerToCustomerWhatsAppLink(params: {
  customerPhone: string
  customerName: string
  businessName: string
  serviceName: string
  date: string
  startTime: string
  status: 'confirmed' | 'canceled' | 'pending'
}): string | null {
  const digits = params.customerPhone.replace(/\D/g, '')
  if (digits.length < 10) return null

  const normalizedPhone = digits.startsWith('55') ? digits : `55${digits}`
  const [year, month, day] = params.date.split('-')
  const formattedDate =
    year && month && day ? `${day}/${month}/${year}` : params.date

  const statusText =
    params.status === 'confirmed'
      ? 'confirmado'
      : params.status === 'canceled'
        ? 'cancelado'
        : 'recebido'

  const message = `Olá, ${params.customerName}! Seu agendamento de *${params.serviceName}* em *${params.businessName}* para *${formattedDate}* às *${params.startTime}* foi *${statusText}*.`

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`
}
