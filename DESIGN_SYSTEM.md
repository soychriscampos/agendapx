# HelloPx Design System

Estado: implementado para la landing pública en la Fase 1. Los valores describen el código actual; no representan un rediseño ni una especificación de producto para la aplicación interna.

## Principios y alcance

- La landing aprobada, especialmente su hero, es la referencia de identidad visual.
- Geist Sans es la familia de interfaz. Tailwind permanece instalado, pero los estilos propios de la landing se implementan con CSS Modules.
- `--hp-*` en `app/globals.css` es el registro compartido de valores. Los nombres evitan colisionar con los estilos del dashboard y la aplicación interna.
- Los valores de color para texto pequeño se separan de los colores de marca decorativos para facilitar contraste accesible.
- Los estilos de la esfera Canvas y las ilustraciones SVG de `ProblemSection` son excepciones especializadas: conservar sus coordenadas, degradados y colores cuando se refactoriza la interfaz que las rodea.

## Tokens implementados

### Color

| Token | Valor | Uso |
|---|---|---|
| `--hp-color-brand` | `#258db0` | Azul de marca para iconos, acentos de texto grande y decoración. |
| `--hp-color-brand-strong` | `#1d718e` | Texto pequeño, estados de interacción y fondo azul con texto blanco. |
| `--hp-color-brand-soft` | `#9bd6e9` | Acento claro sobre superficies oscuras. |
| `--hp-color-brand-inverse` | `#a5d7e8` | Eyebrow y enlaces sobre fondo oscuro. |
| `--hp-color-ink` | `#18181b` | Texto principal y botones primarios. |
| `--hp-color-ink-hover` | `#34343a` | Estado hover de botones primarios. |
| `--hp-color-text` | `#52525b` | Texto secundario y párrafos. |
| `--hp-color-subtle` | `#71717a` | Texto de apoyo. |
| `--hp-color-muted` | `#75868e` | Texto de bajo énfasis. |
| `--hp-color-text-inverse` | `#ffffff` | Texto sobre superficies oscuras o azules. |
| `--hp-color-border` | `#e4e4e7` | Bordes generales. |
| `--hp-color-border-cool` | `#dce8ec` | Bordes con tinte azul. |
| `--hp-color-border-soft` | `#e3e7eb` | Borde de las interfaces ilustrativas. |
| `--hp-color-border-strong` | `#3b484f` | Borde de cards oscuras. |
| `--hp-color-surface` | `#ffffff` | Superficie principal. |
| `--hp-color-surface-soft` | `#f6f8f9` | Sección de selección de modo. |
| `--hp-color-surface-cool` | `#f6f8fa` | Superficie fría de la demo. |
| `--hp-color-surface-row` | `#f3f6f8` | Filas de responsabilidades ilustrativas. |
| `--hp-color-surface-accent` | `#edf5f8` | Fondo del CTA final. |
| `--hp-color-surface-dark` | `#171d22` | Superficie oscura. |
| `--hp-color-error` | `#d76c6c` | Icono de llamada no atendida. |
| `--hp-color-error-text` | `#b65b5b` | Texto de detalle de error. |
| `--hp-color-error-soft` | `#fff5f5` | Fondo de notificación de error. |
| `--hp-color-error-icon` | `#fcebec` | Fondo del icono de error. |
| `--hp-color-error-border` | `#f1dcdc` | Borde de notificación de error. |
| `--hp-color-text-illustration` | `#344451` | Texto dentro de ilustraciones UI. |
| `--hp-color-text-detail` | `#64748b` | Texto secundario dentro de ilustraciones UI. |
| `--hp-color-text-muted` | `#929ba3` | Detalles de bajo énfasis en ilustraciones UI. |

`#258db0` queda reservado para acentos e iconos cuando el tamaño no requiere contraste de texto normal. Los textos pequeños usan `--hp-color-brand-strong`; sobre superficies oscuras se usa `--hp-color-brand-inverse`.

### Tipografía

| Token | Valor |
|---|---|
| `--hp-font-sans` | Geist Sans con fallback Arial/system sans-serif |
| `--hp-font-size-micro` | `0.625rem` |
| `--hp-font-size-label` | `0.6875rem` |
| `--hp-font-size-caption` | `0.75rem` |
| `--hp-font-size-ui` | `0.875rem` |
| `--hp-font-size-body` | `1rem` |
| `--hp-font-size-lead` | `1.125rem` |
| `--hp-font-size-card-title` | `1.25rem` |
| `--hp-font-size-section` | `clamp(2rem, 4vw, 3.0625rem)` |
| `--hp-font-size-display` | `clamp(2.5rem, 5vw, 4.0625rem)` |
| `--hp-font-size-number` | `clamp(2.5625rem, 4.8vw, 3.875rem)` |
| `--hp-font-size-problem-title` | `clamp(1.375rem, 2vw, 1.5rem)` |
| `--hp-font-size-claim` | `clamp(1.625rem, 3vw, 2rem)` |
| `--hp-font-weight-regular / medium / semibold` | `400 / 500 / 600` |
| `--hp-line-height-body / heading` | `1.65 / 1.16` |
| `--hp-letter-spacing-heading` | `-0.035em` |
| `--hp-letter-spacing-tight` | `-0.03em` |

`Geist_Mono` continúa cargada por el layout de la aplicación, pero no es la familia de la landing ni debe usarse como decoración.

### Espaciado, contenedores y forma

- Escala base: `--hp-space-1/2/3/4/6/8/12/16` = `4/8/12/16/24/32/48/64px`.
- Padding inline del botón compartido: `--hp-button-padding-inline` = `19px`; el padding vertical usa `--hp-space-3` (`12px`).
- Padding vertical de sección: `--hp-space-section` = `91px`; en móvil, el componente compartido usa `--hp-space-section-mobile` = `73px`.
- Contenedor: `--hp-container-max` = `1100px`; gutter de escritorio/tablet/móvil = `72/48/36px`.
- Radios: control `8px`, card `12px`, panel `16px`, card oscura de ProblemSection `18px`; VoiceCallDemo baja a `14px` en móvil.
- Iconos: pequeño `16px`, estándar `20px`, destacado `24px`; stroke `1.5`.
- Transición compartida: `--hp-transition-standard` = `180ms`.
- Las media queries conservan los límites actuales de `900px`, `700px`, `620px`, `380px` y `360px`. CSS no permite usar custom properties ordinarias dentro de condiciones `@media`; se registran aquí para evitar introducir valores nuevos y se mantienen junto a los módulos que los consumen.

El hero conserva un ancho local máximo de `1250px`; la demo de voz conserva `680px`. Son excepciones de composición aprobadas, no anchos alternativos para secciones nuevas.

## Componentes compartidos

Implementados en `components/landing/ui.tsx` y `ui.module.css`:

- `Container`: ancho máximo y gutters responsive compartidos; acepta `div`, `header` o `footer`.
- `Section`: spacing estándar o `none` para secciones que ya gestionan su espacio interno.
- `SectionHeading`: eyebrow, título y descripción; tono normal o inverso.
- `Card`: superficie clara o variante oscura; el contenido define su padding según la composición.
- `Button`: variante `primary` o `light`, foco visible y estado deshabilitado.
- `Icon`: wrapper para Lucide React que aplica uno de los tres tamaños compartidos, stroke `1.5` y presentación decorativa accesible.

Las secciones conservan sus composiciones propias y consumen esos componentes cuando coinciden con la misma intención visual.

## Responsive

- `Container` usa gutters de `72px`, `48px` hasta `900px`, y `36px` hasta `620px`.
- Secciones generales usan `91px` de padding vertical y `73px` hasta `620px`.
- ProblemSection apila sus cards a `700px`; mantiene el ajuste compacto de ilustraciones en pantallas pequeñas.
- VoiceCallDemo conserva sus breakpoints específicos; no se alteró su Canvas ni sus estados.
- El marquee y las animaciones existentes respetan `prefers-reduced-motion`.

## Excepciones visuales

- Esfera Canvas en VoiceCallDemo, sus degradados, halo y control de reproducción.
- SVG especializados de ProblemSection, incluidas sus dimensiones y colores de interfaz ilustrativa.
- Estilos de controles propios de calculadora, selector de modo y diálogo, que conservan su interacción actual.
