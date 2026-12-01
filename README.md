# PictoChoose · módulo "El Gran Viaje" (Kallpa-Play AI · 1ASI0404)

Juego con pictogramas para la Asociación Kallpa. El **agente de IA** decide cómo ayudar al jugador
(Q-Learning) y qué pista dar (entropía / ganancia de información).

## Estructura
```
PictoViaje/
├── codigo/
│   ├── frontend/            LO QUE VE EL JUGADOR (HTML + CSS + JS, sin Python)
│   │   ├── index.html       estructura de las pantallas
│   │   ├── css/styles.css   estilos (alto contraste, botones grandes)
│   │   ├── js/app.js        lógica de la pantalla (turnos, aciertos, pistas)
│   │   ├── js/voz.js        voz: audios pregrabados de Kalli o, si faltan, voz del navegador
│   │   ├── js/kalli.js      Kalli, la mascota guía (poses y globo de texto). Elegir "camaleon" o "llama" y el crédito aquí
│   │   ├── img/mascota/     poses del camaleón: pregunta, idea, lentes, graduado
│   │   ├── audio/           voz de Kalli en .mp3 (se crea con generar_audios.py)
│   │   ├── js/api.js        habla con el backend; si no hay backend usa reglas fijas
│   │   ├── js/datos-respaldo.js   copia de los datos (GENERADA, no editar)
│   │   └── img/             pictogramas ARASAAC
│   ├── backend/main.py      SERVIDOR (FastAPI): recibe eventos, devuelve decisiones
│   ├── backend/generar_audios.py   crea la voz de Kalli con voz neuronal (una sola vez)
│   └── ia_models/           EL CEREBRO (Python puro, sin web)
│       ├── entorno.py       estados S, acciones A, carga de datos
│       ├── entropia.py      BASELINE: pista por ganancia de información
│       ├── q_learning.py    MODELO PRINCIPAL: tabla Q
│       ├── simulador.py     jugadores simulados (rápido, normal, lento, frustrable)
│       ├── entrenar_evaluar.py   entrena (5 semillas) y compara 3 agentes
│       ├── demo_consola.py  partida guiada paso a paso en la consola (evidencia Hito 2)
│       ├── agente.py        une Q-Learning + entropía para usarlo en vivo
│       └── q_table.npy      lo aprendido (se regenera al entrenar)
├── datos/
│   ├── escenarios.json      niveles, retos, mensajes y frases de Kalli  <- EDITAR AQUÍ
│   ├── pictogramas.json     catálogo con etiquetas (tags) de cada pictograma
│   └── resultados/          comparacion_agentes.csv, convergencia_semillas.csv,
│                            politica_aprendida.csv y registro de partidas
├── docs/                    FLUJO.md, gráficos (convergencia_q.png, comparacion_agentes.png) e informe
└── requirements.txt
```

## Cómo ejecutarlo (Visual Studio Code + Python 3.9+)
Abrir la carpeta `PictoChoose` en VS Code, abrir una terminal (Ctrl+ñ) y:
```
python -m venv .venv                 # una sola vez: entorno aislado
.venv\Scripts\activate               # Windows   (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt      # una sola vez
python -m codigo.ia_models.entrenar_evaluar   # opcional: reentrena y genera métricas (~10 s)
python -m codigo.ia_models.demo_consola       # opcional: partida guiada en la consola
uvicorn codigo.backend.main:app --reload      # levanta el juego
```
Abrir http://127.0.0.1:8000 en el navegador. Panel del educador: `?educador` al final de la URL.

**Importante:** los comandos se ejecutan desde la carpeta `PictoChoose` (la raíz), no desde `codigo`.
Si abren `index.html` con doble clic funciona en modo respaldo (reglas fijas, sin IA).

## Si cambian los escenarios
1. Editar `datos/escenarios.json` / `datos/pictogramas.json` (cada pictograma lleva `tags`).
2. `python -m codigo.ia_models.exportar_respaldo`
3. `python -m codigo.ia_models.entrenar_evaluar`  (reentrenar el agente)

## Voz de Kalli (que no suene robótica)
El juego trae una voz de respaldo (la del navegador; en **Microsoft Edge** suena mucho más natural que en Chrome).
Para la voz definitiva, generen los audios **una sola vez** (necesita internet, ~2 minutos):
```
pip install edge-tts
python -m codigo.backend.generar_audios                      # voz peruana: es-PE-CamilaNeural
python -m codigo.backend.generar_audios --voz es-MX-DaliaNeural --rehacer   # probar otra voz
```
Se crean `codigo/frontend/audio/*.mp3` e `indice.js`; el juego los usa solos. Si cambian frases en
`datos/escenarios.json`, vuelvan a ejecutar el comando (solo crea los audios que faltan).


## Panel de administración (configurar niveles) · novedades v4
Abrir `http://127.0.0.1:8000/?educador` (o `?admin`, o pulsación larga sobre «PictoChoose», o Ctrl+Mayús+E) → pestaña **⚙️ Niveles**.
- Activar/desactivar niveles y retos, cambiar título e ícono del nivel, reordenar, agregar y borrar.
- Por reto: pictogramas de la pregunta, opciones y cuáles son correctas (✔), cuántas elegir, frase, pista en texto y **pictograma de la pista**.
- **Guardar y aplicar**: con el servidor escribe `datos/escenarios.json` (deja copia `.bak`) y el agente usa los cambios al instante; sin servidor se guarda en el navegador.
- Seguridad: en internet define la variable `ADMIN_PIN` (Render → Environment) y escríbelo en el panel; sin `ADMIN_PIN` solo se puede guardar desde el mismo computador.
- Si cambias una frase, la voz pregrabada de esa frase ya no coincide: se usará la voz del navegador, o vuelve a correr `generar_audios.py`.

## Pistas con pictogramas y sonido
- La pista muestra **pictogramas grandes** (la idea + la respuesta en la pista explícita); al tocar un pictograma suena su nombre, y 🔊 repite la pista.
- Botón 🎵 = efectos de sonido (toque, pista, nivel, acierto); botón 🔊 = voz de Kalli. Se activan por separado.

## Asistente de niveles y monitoreo (para especialistas)
- **🧭 Asistente** (pestaña Niveles): el especialista elige cuántos niveles quiere (1–5) y, por nivel, el **tipo** (¿Adónde voy? · ¿Qué llevo? · ¡Imprevisto!), el **tema** (p. ej. playa, parque, colegio, lluvia), la cantidad de **retos**, de **pictogramas por reto** y cuántos hay que elegir. «Generar niveles» arma todo con el catálogo de pictogramas; luego se puede ajustar a mano y «Guardar y aplicar».
- Cada nivel muestra cuántos retos y cuántos pictogramas por reto tiene.
- **Monitoreo** (pestaña Registro): tabla por nivel con retos completados, aciertos, intentos fallidos, pistas, respuestas mostradas y segundos por reto, de la partida actual y del histórico del servidor (`datos/resultados/registro_partidas.jsonl`).
- Para agregar más situaciones o temas nuevos se agregan pictogramas en `datos/pictogramas.json` y casos en `TIPOS` de `js/admin.js`.

## Pictogramas y niveles nuevos (v8)
- 21 pictogramas nuevos (salud, compras, higiene, ropa, lugares): `img/necesidad`, `img/lugares`, `img/objetos`, registrados en `datos/pictogramas.json`.
- Niveles nuevos en el juego: **4 Cuido mi salud**, **5 Voy de compras**, **6 Me cuido y me visto** (en `datos/escenarios.json`; se pueden ocultar desde el panel).
- El asistente ahora tiene el tipo **¿Qué uso?** y los temas Salud, Compras, Higiene y Ropa.
- Después de editar los JSON a mano: `python -m codigo.ia_models.exportar_respaldo` (desde la carpeta PictoViaje).
