# Referencia (no se despliega)

Contiene una copia íntegra de los archivos del prototipo original (`app.py`,
`engine.py`, `knowledge.py`, `logger.py` y su CSV). No se importan desde la app web.

Su único propósito es permitir regenerar `tests/fixtures/python_golden.json`
con `generar_fixtures.py` y así comprobar que el motor TypeScript reproduce los
mismos valores que el motor Python en todos los casos donde el original funciona.
