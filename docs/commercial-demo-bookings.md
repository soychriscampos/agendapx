# Reservaciones comerciales de HelloPx

La Fase 1 prepara el dominio y las tablas de reservaciones comerciales por separado de las citas de pacientes. No incluye interfaz MASTER, formulario público, envío real de correo ni integración con Google Calendar/Meet.

## Esquema

- `commercial_demo_bookings`: contacto, el campo libre único `city_state`, instante reservado, estado, datos internos y evidencia/versionado del aviso de privacidad.
- `commercial_demo_availability`: ventanas semanales en día ISO (lunes = 1, domingo = 7), interpretadas en la zona horaria comercial.
- `commercial_demo_settings`: una fila singleton con zona horaria, duración, separación, anticipación mínima y máxima.
- `commercial_demo_blocks`: intervalos puntuales que impiden nuevas reservas.
- `commercial_demo_email_deliveries`: un registro por intento de notificación, sin integrar aún un proveedor.

La migración inicial configura lunes a viernes de 15:00 a 18:00, 30 minutos por demo, cero minutos de separación, 24 horas de anticipación mínima, 14 días naturales y `America/Mazatlan`. No inserta reservas ni bloqueos ficticios.

## Integridad y concurrencia

Las mutaciones usan RPCs de servidor protegidas con `SECURITY DEFINER`, `search_path` vacío y permisos `EXECUTE` limitados a `service_role`. Las operaciones de reserva, estado, reprogramación, bloqueos, disponibilidad y configuración toman el mismo advisory transaction lock (`918227, 1`). La comprobación de disponibilidad y la mutación ocurren en la misma transacción. El intervalo entre demostraciones se aplica a reservaciones activas; los bloqueos excluyen el intervalo que cubren.

Una restricción GiST de exclusión impide que reservaciones `PENDING` o `CONFIRMED` se solapen aunque una escritura futura omita la consulta de disponibilidad. El estado `CANCELLED` deja de ocupar el intervalo y la fila permanece como historial. Un bloqueo conflictivo se rechaza. Si falla una reprogramación, la transacción conserva la reservación original.

Transiciones permitidas:

- `PENDING` → `CONFIRMED` o `CANCELLED`.
- `CONFIRMED` → `COMPLETED`, `CANCELLED` o `NO_SHOW`.
- `COMPLETED` → `CONVERTED` o `NOT_CONVERTED`.
- Los estados finales no tienen transiciones de salida.

`CONFIRMED` requiere una URL HTTPS con el dominio exacto `meet.google.com` y código en formato `xxx-xxxx-xxx`. `COMPLETED` y `NO_SHOW` solo se permiten después de `end_at`. Las RPCs y el trigger aplican las mismas reglas; una transición rechazada conserva el intervalo como activo.

Los cambios de disponibilidad, bloqueos, configuración y reservaciones comparten el mismo lock. Cerrar o reemplazar disponibilidad no modifica reservaciones guardadas. Cambiar la zona horaria se rechaza mientras existan reservaciones futuras activas; aumentar el buffer se rechaza si produciría conflictos entre ellas. Los cambios de duración no reescriben los intervalos existentes. Las RPCs devuelven códigos controlados para entradas inválidas y conflictos esperados.

## Seguridad

RLS queda habilitado en todas las tablas. `anon`, `authenticated` y `PUBLIC` no reciben acceso directo ni permiso de ejecución sobre RPCs comerciales. Se revocan explícitamente permisos previos y `service_role` recibe solo `SELECT` directo; las escrituras pasan por RPCs. La migración comprueba los privilegios efectivos, incluida la configuración ACL predeterminada. Las lecturas administrativas deberán validar `requireRole('MASTER')` antes de usar `createAdminClient()`. La creación devuelve un comprobante mínimo (ID, horario y estado), sin datos del prospecto.

Cada intento de correo tiene fila, número y token propios. El claim serializa reintentos, concede un intento a la vez y reemplaza claims `SENDING` abandonados después de 15 minutos. Un intento obsoleto no puede finalizar ni sobrescribir otro posterior. Se pueden reintentar los fallidos y se conserva la clave estable `commercial-demo/<idempotency-key>` para la futura integración con la idempotencia de Resend. `BOOKING_ADMIN_NOTIFICATION` identifica el correo al responsable comercial, separado de los avisos al prospecto. No se envían correos en esta fase.

## Pruebas

`supabase/tests/commercial_demo_booking_domain.sql` es una prueba transaccional para una instancia local/de prueba después de aplicar la migración. Cubre privilegios efectivos, bloqueos, enlaces Meet, transiciones prematuras, disponibilidad y configuración, reprogramaciones, límites y alineación de horarios y reintentos de correo; termina con `ROLLBACK`.

`supabase/tests/commercial_demo_concurrency.sh` crea una carrera con dos procesos `psql` independientes dentro del contenedor PostgreSQL local y espera una reserva exitosa y otra rechazada con `SLOT_TAKEN`. Requiere Docker y `COMMERCIAL_DEMO_TEST_DOCKER_CONTAINER` apuntando al contenedor local `supabase_db_agendapx`; borra únicamente las reservaciones creadas con su marcador aleatorio.

La migración está preparada y pendiente de validación en una instancia de PostgreSQL de prueba. No se ha aplicado a Supabase remoto.
