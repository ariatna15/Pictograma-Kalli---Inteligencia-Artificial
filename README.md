# PictoChoose · módulo "El Gran Viaje" (Kallpa-Play AI · 1ASI0404)

## Integrantes
Bravo Torres, Ariatna Ximena | U20241C593 | Product Owner
Condori Valeriano, Andy Cristian | U20241F798 | Scrum Master
Quispe Llancay Mijhail Jean Pierre | U20241c515 | Developer
Yparraguirre Torres, Javier Andre | U202415138 | Developer

## Estructura
```
PictoViaje/
├── codigo/
│   ├── frontend/           
│   │   ├── index.html      
│   │   ├── css/styles.css  
│   │   ├── js/app.js       
│   │   ├── js/voz.js      
│   │   ├── js/kalli.js     
│   │   ├── img/mascota/    
│   │   ├── audio/     
│   │   ├── js/api.js       
│   │   ├── js/datos-respaldo
│   │   └── img/             
│   ├── backend/main.py      
│   ├── backend/generar_audios.py   
│   └── ia_models/           
│       ├── entorno.py       
│       ├── entropia.py      
│       ├── q_learning.py   
│       ├── simulador.py     
│       ├── entrenar_evaluar.py   
│       ├── demo_consola.py  
│       ├── agente.py       
│       └── q_table.npy      
├── datos/
│   ├── escenarios.json     
│   ├── pictogramas.json    
│   └── resultados/         
│                            
├── docs/      #informe y manual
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
- **🧭 Asistente** (pestaña Niveles): el especialista elige cuántos niveles quiere (1–6) y, por nivel, el **tipo** (¿Adónde voy? · ¿Qué llevo? · ¡Imprevisto!, Cuido mi salud, Voy de compras y, Me cuido y me visto), el **tema** (p. ej. playa, parque, colegio, lluvia), la cantidad de **retos**, de **pictogramas por reto** y cuántos hay que elegir. «Generar niveles» arma todo con el catálogo de pictogramas; luego se puede ajustar a mano y «Guardar y aplicar».
- Cada nivel muestra cuántos retos y cuántos pictogramas por reto tiene.
- **Monitoreo** (pestaña Registro): tabla por nivel con retos completados, aciertos, intentos fallidos, pistas, respuestas mostradas y segundos por reto, de la partida actual y del histórico del servidor (`datos/resultados/registro_partidas.jsonl`).
- Para agregar más situaciones o temas nuevos se agregan pictogramas en `datos/pictogramas.json` y casos en `TIPOS` de `js/admin.js`.


