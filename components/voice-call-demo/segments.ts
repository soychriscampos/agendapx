export type VoiceCallSegment = {
  start: number
  end: number
  speaker: 'Ana' | 'Paciente'
  label: string
  subtitle: string
  context: string
}

export const voiceCallSegments: VoiceCallSegment[] = [
  { start: 0.5, end: 5.48, speaker: 'Ana', label: 'Ana · Recepcionista virtual', subtitle: 'Buenas noches, consultorio de la doctora Ruiz. Le atiende Ana, ¿en qué puedo ayudarle?', context: 'Atendiendo llamada' },
  { start: 5.4, end: 9.58, speaker: 'Paciente', label: 'Paciente', subtitle: 'Buenas noches. Quisiera agendar una cita para mañana.', context: 'Escuchando al paciente' },
  { start: 9.5, end: 15.08, speaker: 'Ana', label: 'Ana · Recepcionista virtual', subtitle: 'Claro, con gusto le apoyo. ¿Sería una primera consulta con la doctora Ruiz o una consulta de seguimiento?', context: 'Identificando tipo de consulta' },
  { start: 15, end: 17.88, speaker: 'Paciente', label: 'Paciente', subtitle: 'Es primera consulta.', context: 'Primera consulta' },
  { start: 17.8, end: 25.48, speaker: 'Ana', label: 'Ana · Recepcionista virtual', subtitle: 'Perfecto, para mañana tengo dos horarios disponibles: a las once y media de la mañana o a las cuatro de la tarde. ¿Qué horario prefiere?', context: 'Ofreciendo horarios' },
  { start: 25.4, end: 28.28, speaker: 'Paciente', label: 'Paciente', subtitle: 'A las cuatro de la tarde está bien.', context: 'Horario seleccionado' },
  { start: 28.2, end: 32.08, speaker: 'Ana', label: 'Ana · Recepcionista virtual', subtitle: 'Muy bien, a las cuatro de la tarde. ¿A nombre de quién quedaría la cita?', context: 'Gestionando cita' },
  { start: 32, end: 34.68, speaker: 'Paciente', label: 'Paciente', subtitle: 'De Carlos López.', context: 'Registrando paciente' },
  { start: 34.6, end: 39.941, speaker: 'Ana', label: 'Ana · Recepcionista virtual', subtitle: 'Listo, Carlos. Su cita queda agendada para mañana a las cuatro de la tarde. Que tenga excelente noche.', context: 'Confirmando cita' },
]

export function getVoiceCallSegmentIndex(currentTime: number) {
  let matchingSegment: number | null = null

  // The most recently started segment takes precedence when speakers overlap.
  for (let index = 0; index < voiceCallSegments.length; index += 1) {
    const segment = voiceCallSegments[index]
    if (currentTime >= segment.start && currentTime < segment.end) matchingSegment = index
  }

  return matchingSegment
}
