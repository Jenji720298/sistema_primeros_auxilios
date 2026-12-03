# Sistema Experto Difuso — versión web

Versión web modular del prototipo de apoyo informativo en primeros auxilios escolares.
**Stack:** Next.js (TypeScript) en Vercel + Supabase (Postgres) + Git.
**El motor Python original queda intacto** en `reference/python/` como fuente de verdad
histórica y para generar los fixtures de equivalencia.

## Estructura

```
src/core/          Dominio puro: tipos, base de conocimiento, motor Mamdani, casos ejemplo
src/adapters/      Persistencia (Supabase). Sin credenciales funciona en modo demo
src/app/api/       Endpoints: POST /api/evaluar, GET /api/historial
src/app/           Páginas: formulario e historial
src/components/    Componentes de UI
tests/             Pruebas del motor + fixtures generados con el motor Python original
supabase/migrations/  Esquema y políticas RLS
reference/         Copia del prototipo original (no se despliega)
```

## Puesta en marcha local

```powershell
npm install
npm run dev        # http://localhost:3000
npm test           # 13 pruebas, incluye 674 casos dorados del motor original
npm run build
```

Sin `.env.local` la app funciona en **modo demo**: evalúa casos pero no guarda historial.

## Supabase

1. Crea un proyecto en Supabase.
2. Ejecuta `supabase/migrations/0001_evaluaciones.sql` en el SQL Editor.
3. Copia `.env.example` a `.env.local` y completa:
   - `NEXT_PUBLIC_SUPABASE_URL` — raíz del proyecto, **sin** `/rest/v1/`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`) — segura para el navegador
   - `SUPABASE_SECRET_KEY` (`sb_secret_...`) — **solo servidor**, nunca con prefijo `NEXT_PUBLIC_` y nunca en Git

La política RLS permite **SELECT público** y no permite INSERT/UPDATE/DELETE desde el
cliente. Las escrituras las hace el route handler con la clave secreta. Si solo está
la clave publishable, el historial se lee pero los registros no se guardan (la respuesta
indica el motivo). La clave secreta debe añadirla el usuario en su entorno local; no se
comparte por chat ni se versiona.

## Vercel

- Importar el repositorio desde GitHub; framework preset: Next.js.
- Configurar las tres variables de entorno anteriores en el proyecto de Vercel.
- No se necesita Python en producción: el motor está en TypeScript.

## Correcciones respecto al prototipo original

1. **Clave de mensaje:** el original hacía `"Básica".lower() == "básica"` y buscaba la
   clave `"basica"` → `KeyError`. Aquí las claves son canónicas (`basica`,
   `intermedia`, `prioritaria`).
2. **Cobertura de reglas:** había combinaciones (p. ej. gravedad 9 / riesgo 1 /
   evolución 1) donde ninguna regla disparaba y la app fallaba. Se añade una regla de
   cobertura explícita: si no dispara ninguna regla original, se clasifica con umbrales
   documentados en `categoriaRespaldo()` y se defuzzifica el consecuente puro
   (17.98 / 53.33 / 85.91). La trazabilidad indica `origen=cobertura`.
   Decisión: evolución súbita con gravedad y riesgo bajos ⇒ **Intermedia**; para
   **Prioritaria** se requiere gravedad o riesgo alto.
3. **Prioridad de seguridad:** las reglas `SEG-01`/`SEG-02` se evalúan **antes** de la
   validación de datos faltantes. Antes, una señal crítica con gravedad ausente devolvía
   "Información insuficiente".

## Verificación de la equivalencia

`reference/generar_fixtures.py` ejecuta el motor Python original sobre las 1.331
combinaciones enteras 0..10 y guarda las 674 que el original evalúa sin error.
`tests/motor.test.ts` exige que el motor TypeScript produzca **el mismo puntaje y
categoría** en esas 674 combinaciones, más un barrido completo de 9.261 puntos
(paso 0.5) sin errores. El puerto replica incluso el remuestreo del universo de salida
que hace `skfuzzy` al añadir los puntos de cruce de cada activación.

Para regenerar los fixtures (necesita Python con `numpy` y `scikit-fuzzy`):

```powershell
$env:PYTHONPATH = "<ruta a sistema_auxilios_difuso\.venv\Lib\site-packages>"
python reference/generar_fixtures.py
```
