// =====================================================================
// PANEL DE ADMINISTRACIÓN · pestaña "Niveles"
// Permite al educador configurar los niveles y retos SIN tocar código:
//   · activar / desactivar niveles y retos · cambiar título e ícono del nivel
//   · cambiar la frase, la pista (texto + pictograma), las opciones y cuáles son correctas
//   · agregar o borrar retos y niveles · cambiar el orden
// Se abre con ?educador (pestaña Niveles) o con ?admin.
// Guarda en el backend (datos/escenarios.json) o, sin servidor, en este navegador.
// =====================================================================
const Admin = (() => {
  let cfg = null, abiertos = new Set(), confirmar = null, aviso = null, historico = null, asist = null, dirty = false;
  const getPin = () => (document.getElementById("pinAdmin") || {}).value || "";
  const NUM = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
  const copia = x => JSON.parse(JSON.stringify(x));
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const raiz = () => document.getElementById("adminNiveles");
  const nivelesOrdenados = () => Object.keys(cfg.niveles).map(Number).sort((a, b) => a - b);

  function abrir() {
    if (!cfg) cfg = copia(Config.todos || { niveles: NIVELES, retos: RETOS });
    pintar();
  }

  const visibles = r => r.opciones.filter(c => r.correctos.includes(c));     // correctas que se pueden tocar
  const picto = c => PICTOS[c] ? PICTOS[c] : { texto: c, img: "", emoji: "❔" };
  const chip = (c, extra = "", cls = "") =>
    `<span class="chip ${cls}"><img src="${esc(encodeURI(picto(c).img))}" alt="" onerror="this.style.visibility='hidden'">${esc(picto(c).texto)}${extra}</span>`;
  const selectPictos = (accion, textoVacio) =>
    `<select data-accion="${accion}"><option value="">${textoVacio}</option>` +
    Object.keys(PICTOS).sort((a, b) => PICTOS[a].texto.localeCompare(PICTOS[b].texto, "es"))
      .map(k => `<option value="${k}">${esc(PICTOS[k].texto)}</option>`).join("") + "</select>";

  const mini = (c, ok = false) => `<span class="mini ${ok ? "ok" : ""}" title="${esc(picto(c).texto)}"><img src="${esc(encodeURI(picto(c).img))}" alt="" onerror="this.style.visibility='hidden'"><small>${esc(picto(c).texto)}</small></span>`;

  function pintarReto(r, idx, pos, total) {
    const abierto = abiertos.has(r.id), off = r.activo === false;
    let h = `<div class="reto ${off ? "off" : ""}" data-i="${idx}">
      <div class="reto-fila">
        <div class="reto-vista">
          <div class="mini-grupo" title="Lo que ve el niño/a arriba">${r.pregunta.map(c => mini(c)).join("")}</div>
          <span class="flecha">➜</span>
          <div class="mini-grupo" title="Dibujos para elegir (en verde, los correctos)">${r.opciones.map(c => mini(c, r.correctos.includes(c))).join("")}</div>
        </div>
        <div class="reto-acc">
          <label class="sw" title="Mostrar este ejercicio en el juego"><input type="checkbox" data-accion="reto-activo" ${off ? "" : "checked"}><i></i></label>
          <button data-accion="subir" ${pos === 0 ? "disabled" : ""} title="Subir">▲</button>
          <button data-accion="bajar" ${pos === total - 1 ? "disabled" : ""} title="Bajar">▼</button>
          <button class="primario" data-accion="editar">${abierto ? "Cerrar" : "✎ Editar"}</button>
        </div>
      </div>
      <div class="reto-frase">“${esc(r.frase)}”</div>`;
    if (abierto) {
      const todos = Object.keys(PICTOS).sort((a, b) => PICTOS[a].texto.localeCompare(PICTOS[b].texto, "es"));
      h += `<div class="editor">
        <div><label>Lo que Kalli dice en voz alta</label><input type="text" class="ancho" data-campo="frase" value="${esc(r.frase)}"></div>
        <div><label>Dibujos de la pregunta (lo que se ve arriba)</label><div class="chips">
          ${r.pregunta.map((c, k) => chip(c, `<button data-accion="quitar-pregunta" data-k="${k}" title="Quitar">✕</button>`)).join("")}
          ${selectPictos("add-pregunta", "+ agregar dibujo…")}</div></div>
        <div><label>Dibujos para elegir · toca ✔ en los que son correctos</label><div class="chips">
          ${r.opciones.map((c, k) => { const ok = r.correctos.includes(c);
            return chip(c, `<button class="tog" data-accion="correcta" data-k="${k}" title="Marcar como correcto">✔</button><button data-accion="quitar-opcion" data-k="${k}" title="Quitar">✕</button>`, ok ? "ok" : ""); }).join("")}
          ${selectPictos("add-opcion", "+ agregar dibujo…")}</div>
          <div class="ayuda">En verde = respuesta correcta. Debe haber al menos 2 dibujos para elegir y 1 correcto.
            ${r.correctos.filter(c => !r.opciones.includes(c)).length ? "También se aceptarían (no aparecen en pantalla): " + r.correctos.filter(c => !r.opciones.includes(c)).map(c => picto(c).texto).join(", ") + "." : ""}</div></div>
        <div class="fila"><label style="margin:0">¿Cuántos dibujos debe elegir?</label>
          <input type="number" min="1" max="${Math.max(1, visibles(r).length)}" data-campo="cuantos" value="${r.cuantos}" style="width:70px">
          <span class="ayuda">(máximo ${Math.max(1, visibles(r).length)})</span></div>
        <div><label>Pista en texto (Kalli la dice si el niño/a pide ayuda)</label><textarea data-campo="pista">${esc(r.pista || "")}</textarea></div>
        <div class="fila"><label style="margin:0">Dibujo de la pista</label>
          <select data-campo="pista_picto"><option value="">Automático</option>` +
          todos.map(k => `<option value="${k}" ${r.pista_picto === k ? "selected" : ""}>${esc(PICTOS[k].texto)}</option>`).join("") +
        `</select></div>
        <div class="fila"><button class="peligro" data-accion="borrar-reto">${confirmar === "reto:" + r.id ? "¿Seguro? Toca otra vez para borrar" : "🗑 Borrar este ejercicio"}</button></div>
      </div>`;
    }
    return h + "</div>";
  }

  function pintar() {
    let h = `<div class="guia"><b>¿Cómo funciona?</b>
        <ol><li><b>Elige</b> cuántos niveles quieres y de qué tipo (cuadro de abajo).</li>
        <li><b>Revisa</b> los ejercicios que se crean; puedes cambiarlos con «✎ Editar».</li>
        <li><b>Guarda</b> con el botón verde. Se guarda <b>solo en tu navegador</b>: otros especialistas no ven tus cambios.</li></ol></div>`;
    if (aviso) h += `<div class="msg ${aviso.tipo}">${esc(aviso.texto)}</div>`;
    h += pintarAsistente();
    h += `<h3 class="sec">Niveles del juego <small>(${Config.usaPropios ? "estás usando tus niveles guardados en este navegador" : "estás viendo el nivel base"})</small></h3>`;
    nivelesOrdenados().forEach(n => {
      const nv = cfg.niveles[n], retos = cfg.retos.map((r, idx) => [r, idx]).filter(([r]) => r.nivel === n);
      h += `<section class="nivel ${nv.activo === false ? "off" : ""}" data-nivel="${n}">
        <div class="nivel-cab">
          <span class="ico-nivel">${esc(nv.icono)}</span>
          <div class="nivel-tit"><small>Nivel ${n}</small>
            <input type="text" class="tit" data-campo="titulo" value="${esc(nv.titulo)}" aria-label="Nombre del nivel"></div>
          <label class="sw con-texto" title="Mostrar este nivel en el juego"><input type="checkbox" data-accion="nivel-activo" ${nv.activo === false ? "" : "checked"}><i></i><span>${nv.activo === false ? "Oculto" : "Visible"}</span></label>
          <button class="peligro" data-accion="borrar-nivel" title="Borrar nivel">${confirmar === "nivel:" + n ? "¿Seguro?" : "🗑"}</button>
        </div>
        <div class="ayuda resumen-nivel">${resumenConfig(retos.map(x => x[0]))}</div>`;
      retos.forEach(([r, idx], k) => { h += pintarReto(r, idx, k, retos.length); });
      h += `<button class="sec-btn" data-accion="nuevo-reto">+ Agregar un ejercicio a este nivel</button></section>`;
    });
    h += `<div class="fila" style="margin:8px 0 14px"><button class="sec-btn" data-accion="nuevo-nivel">+ Agregar un nivel vacío</button>
          <button class="sec-btn" data-accion="restaurar">↺ Volver al nivel base</button>
          <button class="sec-btn" data-accion="exportar">⬇ Exportar mis niveles</button>
          <button class="sec-btn" data-accion="importar">⬆ Importar niveles</button>
          <input type="file" id="archivoNiveles" accept=".json,application/json" hidden></div>
      ${API.disponible ? `<details class="tecnico" style="margin:0 0 90px"><summary>Opciones avanzadas (administrador)</summary>
        <p class="ayuda">Publicar cambia el nivel base que ven <b>todos</b>. En internet pide el PIN del administrador (variable ADMIN_PIN del servidor).</p>
        <button class="sec-btn" data-accion="publicar">📢 Publicar estos niveles como nivel base</button></details>` : ""}
      <div class="pie-admin ${dirty ? "sucio" : ""}"><span>${dirty ? "● Tienes cambios sin guardar" : "✔ Todo guardado"}</span>
        <button class="guardar" data-accion="guardar">💾 Guardar cambios</button></div>`;
    raiz().innerHTML = h;
  }

  // =====================================================================
  // ASISTENTE: el especialista dice "quiero N niveles, de este tipo y tema, con tantos pictogramas"
  // y el panel arma los retos solo con el catálogo de pictogramas (datos/pictogramas.json).
  // =====================================================================
  const OBJ = ["abrigo", "paraguas", "cometa", "computadora", "cuaderno", "gafas", "gorra", "lapiz", "mochila", "pelota", "protector", "sombrilla", "toalla", "fuente_agua", "cubo_pala",
               "dinero", "bolsa", "carrito", "jabon", "champu", "polo", "pantalones_cortos"];
  const LUG = ["dentista", "colegio", "parque", "playa", "restaurante", "doctor", "farmacia", "supermercado", "tienda_ecologica", "museo", "puente"];
  // objetos que se confunden con respuestas válidas en los temas viejos: no se usan como distractores allí
  const EVITAR_GLOBAL = ["dinero", "bolsa", "carrito", "polo", "pantalones_cortos", "jabon", "champu"];
  // Cada "caso" = una situación con sus respuestas válidas (ok) y lo que NO se usa de distractor (evitar)
  const TIPOS = {
    adonde: { nombre: "📍 ¿Adónde voy?", ayuda: "elegir un lugar", icono: "📍", titulo: "¿Adónde voy?", pool: LUG, cuantosMax: 1,
      temas: { todos: "Todos", salud: "Salud", comida: "Comida", compras: "Compras" },
      casos: [
        { tema: "salud",  q: ["dolor_muela"], ok: ["dentista"],    evitar: ["doctor", "farmacia"], frase: "Me duele la muela. ¿Adónde voy?", pista: "Piensa: ¿quién cuida los dientes?", pp: "dolor_muela" },
        { tema: "comida", q: ["hambre"],      ok: ["restaurante", "supermercado"], evitar: ["tienda_ecologica"], frase: "Tengo hambre. ¿Adónde voy?",      pista: "Piensa: ¿dónde se come rico?",       pp: "hambre" },
        { tema: "salud",  q: ["dolor_cabeza"], ok: ["doctor", "farmacia"], evitar: ["dentista"], frase: "Me duele la cabeza. ¿Adónde voy?", pista: "Piensa en quién nos cuida la salud.", pp: "dolor_cabeza" },
        { tema: "salud",  q: ["fiebre"],       ok: ["doctor", "farmacia"], evitar: ["dentista"], frase: "Tengo fiebre. ¿Adónde voy?",       pista: "Piensa en quién nos cuida la salud.", pp: "fiebre" },
        { tema: "salud",  q: ["dolor_tripa"],  ok: ["doctor"], evitar: ["farmacia", "dentista"], frase: "Me duele la tripa. ¿Adónde voy?", pista: "Piensa en quién nos cuida la salud.", pp: "dolor_tripa" },
        { tema: "compras", q: ["comprar"],     ok: ["supermercado", "tienda_ecologica"], evitar: ["farmacia", "restaurante"], frase: "Quiero comprar. ¿Adónde voy?", pista: "Piensa: ¿dónde se compran las cosas?", pp: "comprar" } ] },
    llevo: { nombre: "🎒 ¿Qué llevo?", ayuda: "elegir objetos", icono: "🎒", titulo: "¿Qué llevo?", pool: OBJ, cuantosMax: 3,
      temas: { todos: "Todos", playa: "Playa", parque: "Parque", colegio: "Colegio", compras: "Compras" },
      casos: [
        { tema: "playa",   q: ["playa", "soleado"], ok: ["protector", "toalla", "gafas", "sombrilla", "pelota"], evitar: ["cubo_pala", "cometa", "fuente_agua", "gorra"], frase: "Voy a la playa y hace sol. ¿Qué llevo?", pista: "Hace sol y vamos a la playa. Piensa en cosas para el sol.", pp: "soleado" },
        { tema: "playa",   q: ["playa"], ok: ["cubo_pala", "pelota", "toalla", "protector"], evitar: ["cometa", "fuente_agua", "gafas", "sombrilla", "gorra"], frase: "Voy a la playa a jugar con la arena. ¿Qué llevo?", pista: "Piensa en cosas para jugar en la playa.", pp: "playa" },
        { tema: "colegio", q: ["colegio"], ok: ["mochila", "cuaderno", "lapiz"], evitar: ["computadora"], frase: "Voy al colegio. ¿Qué llevo?", pista: "Piensa en cosas para estudiar.", pp: "colegio" },
        { tema: "parque",  q: ["parque", "soleado"], ok: ["gorra", "cometa", "gafas", "sombrilla"], evitar: ["pelota", "protector", "fuente_agua", "toalla", "cubo_pala"], frase: "Voy al parque y hace sol. ¿Qué llevo?", pista: "Piensa en cosas para jugar y cuidarte del sol.", pp: "soleado" },
        { tema: "compras", q: ["supermercado"], ok: ["dinero", "bolsa", "carrito"], evitar: [], frase: "Voy al supermercado. ¿Qué llevo?", pista: "Piensa en cosas para comprar y cargar.", pp: "supermercado" } ] },
    uso: { nombre: "🧼 ¿Qué uso?", ayuda: "elegir lo que necesito", icono: "🧼", titulo: "¿Qué uso?", pool: OBJ, cuantosMax: 2,
      temas: { todos: "Todos", higiene: "Higiene", ropa: "Ropa", compras: "Compras" },
      casos: [
        { tema: "higiene", q: ["lavado_manos"], ok: ["jabon"], evitar: ["champu", "toalla"], frase: "Voy a lavarme las manos. ¿Qué uso?", pista: "Piensa en algo para limpiar las manos.", pp: "lavado_manos" },
        { tema: "higiene", q: ["banar"], ok: ["jabon", "champu"], evitar: ["toalla"], frase: "Voy a bañarme. ¿Qué uso?", pista: "Piensa en cosas para estar limpios.", pp: "banar" },
        { tema: "ropa",    q: ["soleado"], ok: ["polo", "pantalones_cortos"], evitar: ["gorra", "gafas", "sombrilla", "protector"], frase: "Hace mucho calor. ¿Qué me pongo?", pista: "Hace calor. Piensa en ropa fresca.", pp: "soleado" },
        { tema: "compras", q: ["pagar"], ok: ["dinero"], evitar: [], frase: "Quiero pagar. ¿Qué uso?", pista: "Piensa en lo que se da en la caja.", pp: "pagar" } ] },
    imprevisto: { nombre: "⛈️ ¡Imprevisto!", ayuda: "resolver un problema", icono: "⛈️", titulo: "¡Imprevisto!", pool: OBJ, cuantosMax: 1,
      temas: { todos: "Todos", lluvia: "Lluvia", nieve: "Nieve", calor: "Calor" },
      casos: [
        { tema: "lluvia", q: ["parque", "lluvia"],  ok: ["paraguas"],    evitar: ["toalla", "fuente_agua"], frase: "Estoy en el parque y empezó a llover. ¿Qué necesito?", pista: "Está lloviendo. Piensa en algo para no mojarte.", pp: "lluvia" },
        { tema: "nieve",  q: ["parque", "nevada"],  ok: ["abrigo"],      evitar: [], frase: "Estoy en el parque y está nevando. ¿Qué necesito?", pista: "Hace mucho frío. Piensa en algo que abriga.", pp: "nevada" },
        { tema: "calor",  q: ["parque", "soleado"], ok: ["fuente_agua"], evitar: ["gorra", "gafas", "sombrilla", "protector"], frase: "En el parque hace mucho calor y tengo sed. ¿Qué busco?", pista: "Tienes sed. Piensa en algo para tomar agua.", pp: "fuente_agua" } ] },
  };
  const PALABRA = ["", "una cosa", "dos cosas", "tres cosas"];
  const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const filaNueva = (tipo = "adonde") => ({ tipo, tema: "todos", retos: 2, opciones: 3, cuantos: 1 });
  function asistenteInicial() {
    return { n: 3, filas: [filaNueva("adonde"), Object.assign(filaNueva("llevo"), { retos: 3, opciones: 6, cuantos: 2 }), Object.assign(filaNueva("imprevisto"), { retos: 2, opciones: 3 })] };
  }

  const paso = (campo, v, min, max) => `<span class="paso"><button data-paso="-1" data-asist="${campo}" ${v <= min ? "disabled" : ""}>−</button><b>${v}</b><button data-paso="1" data-asist="${campo}" ${v >= max ? "disabled" : ""}>+</button></span>`;

  function pintarAsistente() {
    asist = asist || asistenteInicial();
    let h = `<details class="asistente" ${asist.abierto !== false ? "open" : ""}><summary>🧭 Crear niveles automáticamente</summary>
      <p class="ayuda">Dinos qué quieres y el panel arma los ejercicios. <b>Reemplaza los niveles actuales</b> (puedes volver atrás con «Volver al nivel base»).</p>
      <div class="frase-grande">Quiero <span data-asist-n>${paso("n", asist.n, 1, 5)}</span> ${asist.n === 1 ? "nivel" : "niveles"}:</div>`;
    asist.filas.slice(0, asist.n).forEach((f, i) => {
      const T = TIPOS[f.tipo], casosTema = T.casos.filter(c => f.tema === "todos" || c.tema === f.tema);
      h += `<div class="fila-nivel" data-fila="${i}"><div class="fn-tit">Nivel ${i + 1}</div>
        <div class="fn-campo"><span>¿De qué trata?</span><select data-asist="tipo">${Object.keys(TIPOS).map(k => `<option value="${k}" ${k === f.tipo ? "selected" : ""}>${TIPOS[k].nombre} — ${TIPOS[k].ayuda}</option>`).join("")}</select></div>
        <div class="fn-campo"><span>Tema</span><select data-asist="tema">${Object.keys(T.temas).map(k => `<option value="${k}" ${k === f.tema ? "selected" : ""}>${T.temas[k]}</option>`).join("")}</select></div>
        <div class="fn-campo"><span>Cantidad de ejercicios</span>${paso("retos", f.retos, 1, 8)}</div>
        <div class="fn-campo"><span>Dibujos para elegir en cada ejercicio</span>${paso("opciones", f.opciones, 2, 6)}</div>
        ${T.cuantosMax > 1 ? `<div class="fn-campo"><span>Dibujos que el niño/a debe elegir</span>${paso("cuantos", f.cuantos, 1, T.cuantosMax)}</div>` : ""}
        <div class="ayuda">${casosTema.length} situación(es) distinta(s) con este tema${f.retos > casosTema.length ? "; los demás ejercicios repetirán la situación con otros dibujos" : ""}.</div></div>`;
    });
    h += `<button class="guardar grande" data-accion="generar">✨ Crear mis niveles</button></details>`;
    return h;
  }

  function generar() {
    const niveles = {}, retos = [], avisos = [];
    let k = 1;
    asist.filas.slice(0, asist.n).forEach((f, i) => {
      const T = TIPOS[f.tipo], n = i + 1;
      const casos = T.casos.filter(c => f.tema === "todos" || c.tema === f.tema);
      const tema = f.tema !== "todos" ? " · " + T.temas[f.tema] : "";
      niveles[n] = { titulo: T.titulo + tema, icono: T.icono, voz: "", activo: true };
      let cola = [];
      for (let r = 0; r < f.retos; r++) {
        if (!cola.length) cola = mezclar(casos);
        const c = cola.pop();
        const cuantos = Math.max(1, Math.min(T.cuantosMax > 1 ? f.cuantos : 1, c.ok.length));
        const nOp = Math.max(Math.min(cuantos + 1, 6), f.opciones);       // al menos un distractor
        const visibles = mezclar(c.ok).slice(0, cuantos);
        const nuevoTema = ["compras", "higiene", "ropa"].includes(c.tema) || f.tipo === "uso";
        const distr = mezclar(T.pool.filter(x => !c.ok.includes(x) && !c.evitar.includes(x) && !c.q.includes(x) && (nuevoTema || !EVITAR_GLOBAL.includes(x))));
        const opciones = mezclar(visibles.concat(distr).slice(0, Math.min(nOp, cuantos + distr.length))
                                 .concat(visibles.filter(() => false)));
        if (f.opciones > opciones.length) avisos.push(`Nivel ${n}: solo hay ${opciones.length} pictogramas disponibles para «${T.titulo}».`);
        const frase = f.tipo !== "adonde" && f.tipo !== "imprevisto" ? c.frase.replace(/(¿Qué (?:llevo|uso|me pongo)\?)/, `$1 Elige ${PALABRA[cuantos]}.`) : c.frase;
        retos.push({ id: "G" + k++, nivel: n, pregunta: c.q.slice(), correctos: c.ok.slice(), cuantos,
                     opciones: opciones.filter(x => visibles.includes(x) || !c.ok.includes(x)), frase, pista: c.pista, pista_picto: c.pp, activo: true });
      }
    });
    cfg = { niveles, retos };
    abiertos = new Set();
    return avisos;
  }

  function alCambiarAsistente(t) {
    const fila = t.closest("[data-fila]"), campo = t.dataset.asist, num = () => Math.max(+t.min || 1, Math.min(+t.max || 99, +t.value || 1));
    if (campo === "n") { asist.n = num(); while (asist.filas.length < asist.n) asist.filas.push(filaNueva("llevo")); }
    else {
      const f = asist.filas[+fila.dataset.fila];
      if (campo === "tipo") { f.tipo = t.value; f.tema = "todos"; f.cuantos = Math.min(f.cuantos, TIPOS[f.tipo].cuantosMax); }
      else if (campo === "tema") f.tema = t.value;
      else f[campo] = num();
    }
    asist.abierto = true; pintar();
  }

  // ---- resumen de la configuración actual ----
  function resumenConfig(retos) {
    const act = retos.filter(r => r.activo !== false);
    if (!act.length) return "Este nivel no tiene ejercicios visibles.";
    const ops = act.map(r => r.opciones.length), min = Math.min(...ops), max = Math.max(...ops);
    return `${act.length} ejercicio(s) · ${min === max ? min : min + " a " + max} dibujos para elegir en cada uno`;
  }

  // =====================================================================
  // MONITOREO por nivel (pestaña Registro): partida actual + histórico del servidor
  // =====================================================================
  function agrupar(eventos) {
    const g = {};
    eventos.forEach(e => {
      if (!e.nivel) return;
      const x = g[e.nivel] = g[e.nivel] || { completados: 0, aciertos: 0, fallos: 0, pistas: 0, mostradas: 0, seg: 0 };
      if (e.accion === "seleccion") e.correcto ? x.aciertos++ : x.fallos++;
      else if (e.accion === "pista") x.pistas++;
      else if (e.accion === "revelado") x.mostradas++;
      else if (e.accion === "completado") { x.completados++; x.seg += e.seg || 0; }
    });
    return g;
  }
  function tabla(titulo, eventos) {
    const g = agrupar(eventos), ns = Object.keys(g).map(Number).sort((a, b) => a - b);
    let h = `<div class="mon-t">${titulo}</div>`;
    if (!ns.length) return h + `<div class="ayuda" style="padding-bottom:8px">Aún no hay datos. Juega un nivel para ver resultados.</div>`;
    ns.forEach(n => {
      const x = g[n], intentos = x.aciertos + x.fallos, pct = intentos ? Math.round(100 * x.aciertos / intentos) : 0;
      const ayudas = x.completados ? x.pistas / x.completados : 0;
      let estado, cls, consejo = "";
      if (!intentos) { estado = "Sin datos"; cls = "n"; }
      else if (pct >= 75 && ayudas <= 0.5) { estado = "✅ Va bien"; cls = "ok"; if (pct >= 95 && !x.pistas) consejo = "Les resulta muy fácil: podrías subir la dificultad (más dibujos para elegir)."; }
      else if (pct >= 50) { estado = "🟡 Algo difícil"; cls = "med"; consejo = "Podrías reducir los dibujos para elegir o repasar este tipo de ejercicio."; }
      else { estado = "🔴 Muy difícil"; cls = "dif"; consejo = "Se equivocan mucho: prueba con menos dibujos para elegir o un tema más sencillo."; }
      const nombre = NIVELES[n] ? NIVELES[n].icono + " " + NIVELES[n].titulo : "Nivel " + n;
      h += `<div class="tarjeta ${cls}"><div class="t-cab"><b>Nivel ${n} · ${esc(nombre)}</b><span class="estado">${estado}</span></div>
        <div class="barra-pct" title="Aciertos a la primera"><i style="width:${pct}%"></i></div>
        <div class="t-txt"><b>${pct}%</b> de aciertos · ${x.completados} ejercicio(s) resuelto(s) · pidieron ayuda ${x.pistas} vez/veces · tardan ${x.completados ? Math.round(x.seg / x.completados) : "–"} s por ejercicio${x.mostradas ? ` · se mostró la respuesta ${x.mostradas} vez/veces` : ""}</div>
        ${consejo ? `<div class="consejo">💡 ${consejo}</div>` : ""}</div>`;
    });
    return h;
  }
  let ultimoReg = [];
  function pintarMonitoreo(registro) {
    ultimoReg = registro;
    const el = document.getElementById("pNiveles"); if (!el) return;
    el.innerHTML = `<div class="monitor">${tabla("Esta partida", registro)}${historico ? tabla("Todas las partidas guardadas en el servidor", historico) : ""}</div>`;
  }
  async function cargarHistorico() {
    document.getElementById("pinFila").hidden = !(API.disponible && API.requierePin);
    if (!API.disponible) return;
    try {
      const r = await fetch("/api/admin/registro", { headers: { "X-Admin-Pin": getPin() } });
      historico = r.ok ? (await r.json()).eventos : null;
    } catch (e) { historico = null; }
    pintarMonitoreo(ultimoReg);
  }

  // ---- validación (misma regla que el backend) ----
  function validar(c = cfg) {
    if (!c || typeof c.niveles !== "object" || !Array.isArray(c.retos)) return "El archivo no tiene el formato correcto.";
    const activos = c.retos.filter(r => r.activo !== false && c.niveles[r.nivel] && c.niveles[r.nivel].activo !== false);
    if (!activos.length) return "Debe quedar al menos un reto activo.";
    for (const r of c.retos) {
      if (!r.id || r.pregunta === undefined || !Array.isArray(r.pregunta) || !Array.isArray(r.opciones) || !Array.isArray(r.correctos)) return "El archivo tiene un ejercicio incompleto.";
      if ([...r.pregunta, ...r.opciones, ...r.correctos].some(k => !PICTOS[k])) return `${r.id}: usa un pictograma que no existe en este juego.`;
      if (!r.frase.trim()) return `${r.id}: escribe la frase del reto.`;
      if (!r.pregunta.length) return `${r.id}: la pregunta necesita al menos un pictograma.`;
      if (r.opciones.length < 2) return `${r.id}: necesita al menos 2 opciones.`;
      if (!visibles(r).length) return `${r.id}: marca al menos una opción correcta (✔).`;
      if (r.cuantos < 1 || r.cuantos > visibles(r).length) return `${r.id}: «cuántas elegir» debe estar entre 1 y ${visibles(r).length}.`;
    }
    for (const n of Object.keys(c.niveles).map(Number)) if (!String(c.niveles[n].titulo || "").trim()) return `Nivel ${n}: escribe un título.`;
    return null;
  }

  function prepararGuardado() {
    const sal = copia(cfg);
    nivelesOrdenados().forEach(n => {                      // la voz del nivel sigue al título
      const nv = sal.niveles[n];
      nv.voz = `Nivel ${NUM[n] || n}. ${nv.titulo}`;
    });
    sal.retos.forEach(r => { if (!r.pista_picto) delete r.pista_picto; });
    sal.retos.sort((a, b) => a.nivel - b.nivel);           // el orden de la lista = orden del juego
    return sal;
  }

  function guardar() {                                     // guarda SOLO en este navegador (cada especialista tiene lo suyo)
    const err = validar();
    if (err) { aviso = { tipo: "err", texto: err }; return pintar(); }
    const sal = prepararGuardado();
    if (!Config.guardarLocal(sal)) { aviso = { tipo: "err", texto: "No se pudo guardar en este navegador (¿modo privado?). Usa «Exportar» para no perder tus niveles." }; return pintar(); }
    cfg = copia(sal); dirty = false; Config.usaPropios = true;
    Config.aplicar(sal);
    aviso = { tipo: "ok", texto: "✔ Guardado en este navegador. Solo tú ves estos niveles; los demás siguen con el nivel base." };
    reiniciarJuego(); pintar();
  }

  async function publicarBase() {                          // avanzado: cambia el nivel base de TODOS (servidor)
    const err = validar(); if (err) { aviso = { tipo: "err", texto: err }; return pintar(); }
    try { await API.guardarConfig(prepararGuardado(), getPin()); aviso = { tipo: "ok", texto: "✔ Publicado como nivel base en el servidor." }; }
    catch (e) { aviso = { tipo: "err", texto: "✘ " + e.message }; }
    pintar();
  }

  function volverBase() {
    Config.borrarLocal(); Config.usaPropios = false;
    const base = Config.base || Config.original;
    Config.aplicar(base); cfg = copia(base); dirty = false;
    aviso = { tipo: "ok", texto: "✔ Volviste al nivel base." };
    reiniciarJuego(); pintar();
  }

  function exportar() {
    if (validar()) { aviso = { tipo: "err", texto: validar() }; return pintar(); }
    const blob = new Blob([JSON.stringify(prepararGuardado(), null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "pictochoose_mis_niveles.json";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function importar(archivo) {
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const c = JSON.parse(lector.result), err = validar(c);
        if (err) throw new Error(err);
        cfg = { niveles: c.niveles, retos: c.retos }; dirty = true; abiertos = new Set();
        aviso = { tipo: "info", texto: "Archivo cargado. Revisa los niveles y pulsa «Guardar cambios» para usarlos." };
      } catch (e) { aviso = { tipo: "err", texto: "No se pudo importar: " + e.message }; }
      pintar();
    };
    lector.readAsText(archivo);
  }

  function recargar() {                                    // cuando llega el nivel base del servidor
    cfg = null; if (!document.getElementById("panel").hidden && !document.getElementById("tabNiveles").hidden) abrir();
  }

  function reiniciarJuego() {                              // para que el juego use la configuración nueva
    if (typeof ronda !== "undefined") { ronda = null; clearTimeout(idleTimer); actual = 0; ultimoNivelMostrado = 0; cerrarAviso(); mostrar("sInicio"); pintarProgreso(); }
  }

  function nuevoId() {
    let k = cfg.retos.length + 1; while (cfg.retos.some(r => r.id === "R" + k)) k++; return "R" + k;
  }

  // ---- eventos ----
  function alClick(e) {
    const st = e.target.closest("[data-paso]");
    if (st) {                                                   // botones − y +
      const campo = st.dataset.asist, d = +st.dataset.paso, fila = st.closest("[data-fila]");
      if (campo === "n") { asist.n = Math.max(1, Math.min(5, asist.n + d)); while (asist.filas.length < asist.n) asist.filas.push(filaNueva("llevo")); }
      else { const f = asist.filas[+fila.dataset.fila], lim = { retos: [1, 8], opciones: [2, 6], cuantos: [1, TIPOS[f.tipo].cuantosMax] }[campo]; f[campo] = Math.max(lim[0], Math.min(lim[1], f[campo] + d)); }
      asist.abierto = true; return pintar();
    }
    const b = e.target.closest("[data-accion]"); if (!b || b.tagName === "SELECT" || b.type === "checkbox") return;
    const a = b.dataset.accion, cardR = b.closest(".reto"), cardN = b.closest(".nivel");
    const r = cardR ? cfg.retos[+cardR.dataset.i] : null, n = cardN ? +cardN.dataset.nivel : null;
    aviso = null; if (!['guardar', 'generar', 'restaurar', 'exportar', 'importar', 'publicar'].includes(a)) dirty = true;
    switch (a) {
      case "guardar": return guardar();
      case "generar": {
        if (!confirm("Se reemplazarán los niveles actuales por los nuevos. ¿Continuar?")) return;
        confirmar = null; const av = generar(); asist.abierto = false; dirty = true;
        aviso = { tipo: av.length ? "info" : "ok", texto: "Niveles generados. Revísalos abajo y pulsa «Guardar y aplicar». " + av.join(" ") }; return pintar();
      }
      case "restaurar":
        if (!confirm("Se borrarán tus niveles guardados en este navegador y se volverá al nivel base. ¿Continuar?")) return;
        return volverBase();
      case "exportar": return exportar();
      case "importar": return document.getElementById("archivoNiveles").click();
      case "publicar":
        if (!confirm("Esto cambia el nivel base para TODOS los especialistas. ¿Continuar?")) return;
        return publicarBase();
      case "nuevo-nivel": {
        const nuevo = Math.max(0, ...nivelesOrdenados()) + 1;
        cfg.niveles[nuevo] = { titulo: "Nuevo nivel", icono: "⭐", voz: "", activo: false }; break;     // nace desactivado hasta tener retos
      }
      case "borrar-nivel":
        if (confirmar !== "nivel:" + n) { confirmar = "nivel:" + n; return pintar(); }
        confirmar = null; delete cfg.niveles[n]; cfg.retos = cfg.retos.filter(x => x.nivel !== n); break;
      case "nuevo-reto": {
        const id = nuevoId();
        const op = Object.keys(PICTOS).slice(0, 3);
        cfg.retos.push({ id, nivel: n, pregunta: [op[0]], correctos: [op[1]], cuantos: 1, opciones: op, frase: "Escribe aquí la frase del reto", pista: "Escribe aquí la pista", activo: false });
        abiertos.add(id); aviso = { tipo: "info", texto: "Reto nuevo creado (desactivado): edítalo y actívalo con la casilla." }; break;
      }
      case "editar": abiertos.has(r.id) ? abiertos.delete(r.id) : abiertos.add(r.id); break;
      case "subir": case "bajar": {
        const mismos = cfg.retos.map((x, idx) => [x, idx]).filter(([x]) => x.nivel === r.nivel);
        const pos = mismos.findIndex(([x]) => x === r), otro = mismos[pos + (a === "subir" ? -1 : 1)];
        if (otro) { const i1 = +cardR.dataset.i, i2 = otro[1]; [cfg.retos[i1], cfg.retos[i2]] = [cfg.retos[i2], cfg.retos[i1]]; }
        break;
      }
      case "correcta": {
        const c = r.opciones[+b.dataset.k], i = r.correctos.indexOf(c);
        i >= 0 ? r.correctos.splice(i, 1) : r.correctos.push(c);
        r.cuantos = Math.min(Math.max(1, r.cuantos), Math.max(1, visibles(r).length)); break;
      }
      case "quitar-opcion": {
        const c = r.opciones[+b.dataset.k]; r.opciones.splice(+b.dataset.k, 1);
        r.correctos = r.correctos.filter(x => x !== c); r.cuantos = Math.min(r.cuantos, Math.max(1, visibles(r).length)); break;
      }
      case "quitar-pregunta": r.pregunta.splice(+b.dataset.k, 1); break;
      case "borrar-reto":
        if (confirmar !== "reto:" + r.id) { confirmar = "reto:" + r.id; return pintar(); }
        confirmar = null; cfg.retos.splice(+cardR.dataset.i, 1); break;
      default: return;
    }
    if (a !== "borrar-nivel" && a !== "borrar-reto") confirmar = null;
    pintar();
  }

  function alCambiar(e) {
    const t = e.target, cardR = t.closest(".reto"), cardN = t.closest(".nivel");
    if (t.dataset.asist) return alCambiarAsistente(t);
    if (!cardN) return;
    dirty = true;
    const n = +cardN.dataset.nivel, r = cardR ? cfg.retos[+cardR.dataset.i] : null, a = t.dataset.accion, c = t.dataset.campo;
    if (a === "nivel-activo") { cfg.niveles[n].activo = t.checked; return pintar(); }
    if (a === "reto-activo")  { r.activo = t.checked; return pintar(); }
    if (a === "add-opcion" && t.value) { if (!r.opciones.includes(t.value)) r.opciones.push(t.value); return pintar(); }
    if (a === "add-pregunta" && t.value) { if (!r.pregunta.includes(t.value)) r.pregunta.push(t.value); return pintar(); }
    if (c === "pista_picto") { r.pista_picto = t.value; return; }
    if (!c) return;
    if (r) r[c] = c === "cuantos" ? Math.max(1, Math.min(+t.value || 1, Math.max(1, visibles(r).length))) : t.value;
    else cfg.niveles[n][c] = t.value;
  }

  function iniciar() {
    raiz().addEventListener("change", e => { if (e.target.id === "archivoNiveles" && e.target.files[0]) { importar(e.target.files[0]); e.target.value = ""; } }, true);
    // recordar si el especialista cerró o abrió el asistente (si no, cada cambio lo reabría)
    raiz().addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("asistente") && asist) asist.abierto = e.target.open; }, true);
    raiz().addEventListener("click", alClick);
    raiz().addEventListener("change", alCambiar);
    raiz().addEventListener("input", e => {                // escribir sin perder el foco: solo actualiza el modelo
      const t = e.target; if (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA") return;
      if (t.type === "checkbox" || t.type === "number") return;
      const cardR = t.closest(".reto"), cardN = t.closest(".nivel"), c = t.dataset.campo; if (!c || !cardN) return;
      if (!dirty) { dirty = true; const pa = document.querySelector(".pie-admin"); if (pa) { pa.classList.add("sucio"); pa.firstElementChild.textContent = "● Tienes cambios sin guardar"; } }
      if (cardR) cfg.retos[+cardR.dataset.i][c] = t.value; else cfg.niveles[+cardN.dataset.nivel][c] = t.value;
    });
  }
  iniciar();
  document.getElementById('pinAdmin').addEventListener('change', cargarHistorico);
  if (!document.getElementById('panel').hidden) { abrir(); pintarMonitoreo(typeof registro !== 'undefined' ? registro : []); cargarHistorico(); }
  return { abrir, recargar, pintarMonitoreo, cargarHistorico };
})();