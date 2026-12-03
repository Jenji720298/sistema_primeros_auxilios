# Sistema Experto Difuso — versión web (alineada al informe)

Implementación web del sistema descrito en *Informe de Sistemas Inteligentes*:
**4 emergencias, 12 variables de entrada, 11 reglas difusas y 5 reglas de seguridad**,
con Mamdani, explicación con grados de activación y registro de ejecuciones.

Stack: **Next.js (TypeScript) + Supabase + Git/Vercel**. No se usa Python en producción.

## Requerimientos del informe y dónde se atienden

| Req. | Implementación |
|---|---|
| RF1 | Selector de emergencia (`caida`, `herida`, `golpe_cabeza`, `intoxicacion`) en `src/core/base_conocimiento.json` y en el formulario |
| RF2 | Validación de campos obligatorios y rangos en `src/app/api/evaluar/route.ts` (0–10; personas 0–30) |
| RF3 | Motor Mamdani en `src/core/motor.ts` (AND=mín, OR=máx, defuzzificación por centroide con remuestreo) |
| RF4 | Salidas `Baja`, `Media`, `Alta` según puntaje 0–100 |
| RF5 | `justificacion` y `trazabilidad` incluyen datos, reglas activadas y **grado de activación** |
| RF6 | RS1–RS4 se evalúan antes que el puntaje y que la completitud; fuerzan prioridad alta |
| RF7 | Derivación para `fuera_de_alcance` y para datos insuficientes (RS5) |
| RF8 | Cada evaluación se guarda en Supabase: emergencia, datos, reglas, salida y fecha |
| RF9 | **Retirado a solicitud del usuario**: ya no se muestra el aviso de "no diagnóstico" |
| RNF1/RNF3 | La propia aplicación web (sin trabajo adicional de interfaz, según indicación) |
| RNF2 | `trazabilidad` JSON por ejecución |
| RNF4 | Inferencia en milisegundos; respuesta HTTP inmediata |
| RNF5 | **No se almacena identificador de evaluador ni dato personal** |
| RNF6 | Reglas y funciones de pertenencia en `src/core/base_conocimiento.json`, archivo separado y editable |

## Estructura

```
src/core/base_conocimiento.json    ← base de conocimiento editable (RNF6)
src/core/conocimiento.ts           ← carga del JSON y helpers
src/core/motor.ts                  ← inferencia, seguridad, derivación, explicación
src/core/difuso.ts                 ← trimf/trapmf/interpolación/centroide
src/core/casosEjemplo.ts           ← 4 emergencias + casos límite L1, L2, L5, L7
src/adapters/supabase.ts           ← persistencia (RF8)
src/app/api/                       ← POST /api/evaluar, GET /api/historial
src/components/                    ← formulario y resultado
tests/motor.test.ts                ← 11 pruebas de los requerimientos
supabase/migrations/               ← 0001 (tabla/RLS) y 0002 (campos del informe)
reference/                         ← prototipo Python anterior (solo referencia histórica)
tests/fixtures/python_golden.json  ← fixtures del prototipo anterior, ya no los usa el test actual
```

## Puesta en marcha

```powershell
npm install
npm test           # 11 pruebas
npm run dev        # http://localhost:3000
npm run build
```

## Supabase

1. Ejecutar `supabase/migrations/0001_evaluaciones.sql` (tabla + RLS de lectura pública).
2. Ejecutar `supabase/migrations/0002_requerimientos_informe.sql` (campos nuevos y grants).
3. `.env.local` (ignorado por Git):
   - `NEXT_PUBLIC_SUPABASE_URL` (raíz, sin `/rest/v1/`)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`)
   - `SUPABASE_SECRET_KEY` (`sb_secret_...`, solo servidor)

Si solo está la clave publishable, la app evalúa pero no guarda; la respuesta lo indica.

## Decisiones documentadas

- Se mantienen **exactamente 16 reglas** (11 difusas + 5 de seguridad), como en el informe.
  Para corregir L1, L2, L5 y L7 se ajustaron las **funciones de pertenencia** (no se añadieron
  reglas nuevas): `dolor.leve = [0,0,2,3.5]` y `sintomas_respiratorios.leves = [0.5,1.5,5.5,7]`.
- RS5 se implementa como "datos insuficientes → derivación, nunca prioridad baja" (RF7).
- Se eliminó el campo `observador` del formulario y de la base de datos por RNF5.
- El informe no incluye la matriz de los 30 casos ni sus orientaciones de referencia
  completas; la verificación usa los cuatro casos límite que sí describe (L1, L2, L5 y L7)
  más un barrido de todas las emergencias. **No se ha realizado validación clínica.**

## Advertencia

Prototipo académico para escenarios simulados. No emite diagnósticos médicos ni sustituye
la atención de salud. Requiere validación clínica antes de cualquier uso real.
