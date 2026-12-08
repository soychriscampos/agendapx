# HelloPx — Especificación maestra de la landing

Estado: diseño conceptual aprobado, 7 de diciembre de 2026. Sustituye el inventario provisional de LANDING_SPEC.md al implementarse. No representa una validación de capacidades en producción.

## Alcance y prioridades
Implementar exclusivamente la landing pública sobre la arquitectura de Fase 1. Leer AGENTS.md, DESIGN_SYSTEM.md y LANDING_VISUAL_SPEC.md. Usar landing-reference.html como referencia de composición, no como código de producción. Preservar autenticación, redirección de usuarios autenticados, rutas legales, diálogo de demo, agenda interna y lógica existente. No instalar dependencias ni hacer commit/push sin autorización. Mantener los bloques de Next.js en AGENTS.md.

Orden definitivo: Header → 01 Hero con VoiceCallDemo y marquee → 02 Problema → 03 Funcionalidades → 04 Especialización → 05 Modos de atención → 06 Calculadora → 07 Cómo funciona → 08 Privacidad y límites → 09 FAQ → 10 Cierre comercial → Footer. Retirar del renderizado el statement 24/7 independiente y AudioPreviewSection redundante; no borrar archivos heredados sin autorización. Reubicar Cómo funciona. Mantener enlaces y anclas operativas.

Nota de mantenimiento: `StatementSection` y `AudioPreviewSection` se conservan como componentes heredados sin renderizar para revisión futura.

## 01. Hero
Eyebrow: Diseñado para consultorios y clínicas.

H1 (dos líneas, un único h1): Sin llamadas perdidas. / Sin citas perdidas.

Descripción: HelloPx crea tu recepcionista virtual con IA y voz natural para tu consultorio o clínica. Agenda citas, llama para confirmarlas y atiende las llamadas de tus pacientes al instante, incluso fuera de horario.

CTA: Agenda tu demo ↗ (diálogo existente).

Preservar VoiceCallDemo real: Canvas, algoritmo, degradados, reproducción de `/audio/demo-hellopx.mp3`, timestamps, subtítulos, estados idle/playing/paused/ended/error, volumen y resultado de cita. No sustituir por la ilustración estática del HTML. Mantener contexto Dra. Ruiz, 21:37 h, Ana y Carlos López, primera consulta mañana 4 pm. Conservar disclaimer: Llamada de demostración en entorno controlado. La experiencia puede variar según la calidad de señal, conectividad y otros factores externos.

Marquee: Tu mismo número · Atención inmediata · Disponibilidad 24/7 · Especialización en áreas de la salud. Mantener movimiento reducido.

## 02. El problema
Eyebrow: LA REALIDAD DE TU CONSULTORIO

H2: Los pacientes no siempre vuelven a llamar.

Intro: Incluso con un excelente equipo, hay momentos en los que atender todas las llamadas resulta difícil.

Card izquierda: **Tú o tu equipo están ocupados.** Atendiendo pacientes, gestionando citas o realizando tareas administrativas. No siempre es posible contestar cada llamada.

Ilustración: Recepción del consultorio; Atención a pacientes / Gestión de citas / Tareas administrativas, iconos de reloj; notificación roja suave Llamada sin atender / Paciente nuevo.

Card derecha: **Cuando no están.** Por las noches, los fines de semana o durante las vacaciones, tus pacientes siguen necesitando atención.

Ilustración: Fuera de horario; 21:37; Consultorio cerrado; 1 llamada perdida. Preservar implementación aprobada.

Cierre: Una llamada sin atender. / Una posible cita perdida.

## 03. Funcionalidades
Eyebrow: MUCHO MÁS QUE CONTESTAR LLAMADAS

H2: Una recepcionista que conoce tu consultorio.

Intro: Desde la primera llamada hasta la confirmación de una cita, tu recepcionista virtual se encarga de la atención telefónica inmediata de tus pacientes.

1. **Atiende cada llamada.** Con voz natural, en español y sin hacer esperar a tus pacientes. Visual: Llamada entrante / Paciente nuevo / En conversación / 01:24 y onda estática.
2. **Agenda citas.** Consulta tu disponibilidad y concreta citas durante la misma llamada. Visual: Horarios disponibles (09:00, 10:30, 12:00, 15:00, 16:00, 17:30); 16:00 seleccionado; Cita agendada · 16:00 h.
3. **Confirma tus citas.** Llama a tus pacientes antes de su consulta para confirmar su asistencia, sin ocupar el tiempo de tu equipo. Card oscura de ancho completo; Próximas citas: María G. 09:00 Confirmada; Carlos L. 10:30 Confirmada; Ana M. 12:00 Pendiente.
4. **Resuelve dudas.** Proporciona información autorizada sobre tus servicios, horarios, ubicación y precios. Visual: Paciente «¿Cuál es el costo de la consulta?» / Recepcionista virtual «La primera consulta tiene un costo de $800.»
5. **Todo en una agenda.** Tu equipo y tu recepcionista virtual trabajan sobre la misma agenda. Visual: agenda semanal Lun–Vie, 09:00–12:00, bloques de citas.

Cierre: Tú atiendes a tus pacientes. / Tu recepcionista virtual de HelloPx atiende el teléfono.

## 04. Especialización médica
Eyebrow: DISEÑADO PARA LA ATENCIÓN MÉDICA

H2: Cada consultorio es diferente. / Su recepcionista también debería serlo.

Descripción: HelloPx crea una recepcionista virtual que conoce tus servicios, horarios y forma de trabajar. Tú estableces las reglas, ella las sigue.

- Tus tipos de consulta — Duración, precios y requisitos.
- Tus tiempos — Horarios, vacaciones y disponibilidad.
- Tus protocolos — Preguntas e información autorizada.
- Tus condiciones — P. ej. requisitos de anticipo para agendar.

Visual: Mi consultorio / Configuración de recepcionista. Tipos de consulta: Primera consulta 60 min $1,000; Seguimiento 30 min $800. Días L M M J V activos, S D inactivos. 09:00 — 17:00 h. Solicitar anticipo: $500 por primera consulta, toggle ilustrativo. Preguntas al paciente: Nombre completo; ¿Es tu primera consulta?; Motivo de la consulta. Cierre: Configurada para tu consultorio. Omitir rótulos «Datos ilustrativos» y «Datos ficticios» de las ilustraciones.

No presentar solicitud de anticipo como cobro automático. Datos ficticios. Controles decorativos, no interactivos.

## 05. Tú decides cuándo entra en acción
Eyebrow: SE ADAPTA A TU EQUIPO

H2: Tú decides cuándo entra en acción.

Intro: Con o sin recepcionista, HelloPx se adapta a la manera en que atiendes las llamadas de tu consultorio.

Selector: Todas las llamadas / Sólo las que no contestas (predeterminado).

Modo no contestadas: Llamada entrante → Tú o tu equipo → Si contestas: Atiendes al paciente / Si no contestas: Entra tu recepcionista virtual. Título: Un respaldo para tu equipo. Texto: Sigue atendiendo las llamadas como siempre. Activa HelloPx cuando estés ocupado, fuera de horario o cuando necesites que entre en acción.

Modo todas: Llamada entrante → Tu recepcionista virtual → Paciente atendido. Título: Tu recepción telefónica, cubierta. Texto: Tu recepcionista virtual atiende directamente las llamadas de tus pacientes, mientras tú y tu equipo se concentran en otras responsabilidades.

Pie: Tus pacientes siguen llamando al número de siempre. / Sujeto a la compatibilidad del servicio de desvío de tu línea telefónica.

Interacción: botones accesibles con aria-pressed, actualización de diagrama y texto, transición 180 ms, altura estable, reduced motion. No CTA adicional.

## 06. Calculadora de oportunidades
Eyebrow: EL VALOR DE CADA LLAMADA

H2: ¿Cuánto te cuesta no contestar el teléfono?

Texto: Detrás de una llamada sin atender podría haber un paciente buscando una cita. Utiliza los números de tu consultorio y descubre cuánto podrían representar esas oportunidades al mes.

Nota izquierda: Los números de tu consultorio. / Sin estadísticas genéricas ni ingresos garantizados.

Sliders: Llamadas sin atender al mes (35 inicial); Precio de tu consulta ($1,000 inicial); Posible conversión en citas (40% inicial). Preservar rangos/pasos de la implementación existente; los del HTML son orientativos (0–100 paso 5, 200–2500 paso 100, 0–100 paso 5).

Cálculo obligatorio: `appointments = Math.floor(calls * conversion / 100); revenue = appointments * price;` Mostrar número entero, singular/plural correcto, importe MXN sin decimales. Resultado inicial $14,000 MXN / mes y 14 citas potenciales al mes. Actualización inmediata; no retrasar resultado por animación.

Nota: Estimación basada en tus propios datos.

## 07. Cómo funciona
Eyebrow: COMENZAR ES SENCILLO

Encabezado e introducción centrados. En la ilustración del paso 02, conectar Tu número → Conexión verificada → Recepcionista virtual mediante tres bloques de proporciones iguales unidos por una línea vertical.

H2: Tu recepcionista virtual en tres pasos.

Intro: Te acompañamos desde la configuración de tu recepcionista hasta su primera llamada.

- 01 — PERSONALIZAMOS. **Creamos tu recepcionista.** Configuramos su voz, la información de tu consultorio y las reglas que deberá seguir al atender a tus pacientes. Visual: Tu consultorio, checklist Tipos de consulta / Horarios de atención / Reglas del consultorio.
- 02 — CONECTAMOS. **Enlazamos tu número.** Configuramos el desvío de llamadas de tu línea telefónica. Tus pacientes siguen utilizando el número que ya conocen. Visual: Tu número → conexión verificada → Recepcionista virtual.
- 03 — ACTIVAMOS. **Lista para contestar.** Realizamos pruebas contigo y, cuando todo esté listo, tu recepcionista virtual comienza a atender las llamadas. Visual: Recepcionista virtual / Disponible.

Pie: Te acompañamos durante todo el proceso. / La conexión está sujeta a la compatibilidad de tu línea telefónica.

## 08. Privacidad y límites
Eyebrow: TECNOLOGÍA CON RESPONSABILIDAD

H2: La atención médica es tuya. La atención telefónica, de HelloPx.

Intro: Tu recepcionista virtual tiene un propósito claro: facilitar la atención administrativa de tus pacientes, respetando los límites de su función.

Lo que sí hace: Gestiona y confirma citas. / Proporciona información autorizada. / Recopila los datos necesarios para agendar. / Sigue las reglas de tu consultorio.

Lo que no hace: No realiza diagnósticos. / No prescribe medicamentos. / No proporciona consejos médicos. / No sustituye la atención de un profesional de la salud.

La privacidad también importa. Conoce cómo tratamos la información y el alcance de nuestros servicios. Enlaces: Aviso de privacidad ↗ / Términos del servicio ↗ (usar rutas reales existentes).

No afirmar HIPAA, certificaciones, residencia de datos, cifrado extremo a extremo ni cumplimiento garantizado.

## 09. Preguntas frecuentes
Eyebrow: RESOLVEMOS TUS DUDAS

H2: Preguntas frecuentes.

Intro: Todo lo que necesitas saber antes de integrar una recepcionista virtual a tu consultorio.

Título centrado, acordeones centrados en contenedor estrecho, texto alineado a izquierda. Todas cerradas al inicio, una abierta a la vez. Sin CTA secundario.

1. ¿Necesito cambiar el número de mi consultorio? — No. Tus pacientes pueden seguir llamando al número de siempre. Configuramos el desvío de llamadas, siempre que tu línea telefónica sea compatible.
2. ¿Puedo utilizar HelloPx si ya tengo recepcionista? — Por supuesto. Tu recepcionista virtual puede atender las llamadas que tu equipo no pueda contestar, mientras este continúa realizando sus actividades habituales.
3. ¿Y si no tengo recepcionista? — Tu recepcionista virtual puede encargarse de la atención telefónica mientras tú te concentras en atender a tus pacientes.
4. ¿Puedo seguir gestionando mis citas manualmente? — Sí. HelloPx cuenta con una agenda integrada en la que tú y tu equipo pueden consultar, agregar y cancelar citas, además de las que gestione tu recepcionista virtual.
5. ¿Qué pasa si salgo de vacaciones o asisto a un congreso? — Puedes bloquear los días en los que no tendrás disponibilidad. Tu recepcionista virtual seguirá las reglas de tu agenda y no ofrecerá citas en esos periodos.
6. ¿Puedo solicitar un anticipo para agendar una cita? — Sí. Tu recepcionista virtual puede informar al paciente sobre el anticipo requerido y seguir el proceso establecido por tu consultorio. Esto no implica un cobro automático.
7. ¿Mis pacientes sabrán que hablan con una recepcionista virtual? — HelloPx está diseñado para ofrecer una conversación natural y transparente. La recepcionista virtual puede identificarse como tal al atender las llamadas.
8. ¿Qué pasa si un paciente hace una pregunta médica? — Tu recepcionista virtual se limita a proporcionar información administrativa autorizada. No diagnostica, receta ni ofrece consejos médicos.
9. ¿Cómo puedo saber si HelloPx es adecuado para mi consultorio? — Agenda una demostración. Revisaremos contigo tu forma de trabajar, las necesidades de tu consultorio y la compatibilidad de tu línea telefónica.

## 10. Cierre comercial
Eyebrow: ESTAMOS CONSTRUYENDO EL FUTURO

H2: Una nueva forma de atender / a tus pacientes.

Descripción: Integra a tu consultorio o clínica una recepcionista virtual siempre disponible que conoce tu forma de trabajar. Menos carga de trabajo para ti y tu equipo, con atención inmediata para tus pacientes.

CTA: Agenda tu demo ↗. Microcopy: Podemos hacerte una demostración personalizada y sin compromiso.

Beneficios: Tu mismo número · Disponibilidad 24/7 · A tu medida.

Esfera decorativa estática. No mencionar consultorios fundadores, primeros clientes, descuentos de lanzamiento ni testimonios inventados.

## Header y footer
Preservar logo, CTA existente, navegación a Cómo funciona, Calculadora y FAQ, rutas legales Términos, Privacidad, Eliminación de datos, crédito y año dinámico. Descripción del footer: «HelloPx crea tu recepcionista virtual con IA y voz natural para tu consultorio o clínica.» Mantener enlace externo existente. No inventar rutas ni contactos.

## Validación previa a publicación
Confirmar capacidades y condiciones reales: llamadas salientes/confirmaciones, tipos de consulta, anticipos, identificación como recepcionista virtual, disponibilidad y compatibilidad telefónica. Si alguna afirmación no está sustentada por el producto, reportarla antes de publicar; no inventar funcionalidades. Revisar contraste, teclado, reduced motion, responsive (360, 390, 768, 1024, 1440 px), ausencia de overflow, audio real completo, diálogo de demo, enlaces legales, autenticación, agenda y dashboard. Ejecutar build, typecheck, lint focalizado y general; informar errores heredados sin eliminarlos. Revisar git diff y npm audit. No comprometer ni desplegar automáticamente.
