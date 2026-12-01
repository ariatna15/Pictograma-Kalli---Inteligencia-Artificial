// =====================================================================
// COMUNICACIÓN CON EL BACKEND (Python). Si el servidor no responde, el juego
// sigue funcionando con las reglas fijas de la demo (modo respaldo).
// =====================================================================
// ---------------------------------------------------------------------
// CONFIGURACIÓN DE NIVELES Y RETOS (la edita el panel de administración, js/admin.js)
//  - Con backend: se guarda en datos/escenarios.json.
//  - Sin backend: se guarda en este navegador (localStorage) y se aplica al abrir el juego.
// "activo: false" en un nivel o reto lo oculta del juego sin borrarlo.
// ---------------------------------------------------------------------
const Config = {
  original: JSON.parse(JSON.stringify({ niveles: NIVELES, retos: RETOS })),   // copia de datos-respaldo.js
  base: null,                                                                  // nivel base del servidor (datos/escenarios.json)
  usaPropios: false,
  todos: null,                                                                 // todo, incluso lo desactivado
  clave: "pictochoose_config",
  aplicar(cfg) {
    this.todos = JSON.parse(JSON.stringify(cfg));
    NIVELES = JSON.parse(JSON.stringify(cfg.niveles));
    RETOS = cfg.retos
      .map((r, i) => [r, i])
      .filter(([r]) => r.activo !== false && cfg.niveles[r.nivel] && cfg.niveles[r.nivel].activo !== false)
      .sort((a, b) => a[0].nivel - b[0].nivel || a[1] - b[1])        // por nivel, respetando el orden del panel
      .map(([r]) => r);
  },
  cargarLocal() { try { return JSON.parse(localStorage.getItem(this.clave)); } catch (e) { return null; } },
  guardarLocal(cfg) { try { localStorage.setItem(this.clave, JSON.stringify(cfg)); return true; } catch (e) { return false; } },
  borrarLocal() { try { localStorage.removeItem(this.clave); } catch (e) {} },
};

const API = {
  disponible: false,
  requierePin: false,
  async init() {                       // trae el NIVEL BASE (datos/escenarios.json) desde el backend
    try {
      const r = await fetch("/api/retos");
      if (r.ok) {
        const d = await r.json();
        PICTOS = d.pictos; if (d.frases) FRASES = d.frases;
        Config.base = { niveles: d.niveles, retos: d.retos };
        this.disponible = true;
        try { this.requierePin = (await (await fetch("/api/admin/estado")).json()).requiere_pin; } catch (e) {}
      }
    } catch (e) { /* sin backend: modo respaldo */ }
    // Cada especialista ve SUS niveles (guardados en este navegador); si no tiene, el nivel base.
    const base = Config.base || Config.original, local = Config.cargarLocal();
    Config.aplicar(local && local.niveles && local.retos ? local : base);
    Config.usaPropios = !!(local && local.niveles && local.retos);
    if (typeof Admin !== "undefined") Admin.recargar();
  },
  async guardarConfig(cfg, pin) {      // el panel de administración guarda aquí
    const r = await fetch("/api/admin/config", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Pin": pin || "" }, body: JSON.stringify(cfg) });
    if (!r.ok) {
      let msg = "No se pudo guardar";
      try { const e = await r.json(); msg = typeof e.detail === "string" ? e.detail : msg; } catch (x) {}
      throw new Error(msg);
    }
  },
  async decidir(estado) {              // el agente responde qué hacer
    if (!this.disponible) return null;
    try {
      const r = await fetch("/api/agente/decidir", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(estado) });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  },
  registrar(ev) {                      // guarda cada evento de la partida (no espera respuesta)
    if (!this.disponible) return;
    fetch("/api/registro", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ev) }).catch(() => {});
  },
};
window.onPictoEvento = ev => API.registrar(ev);

// Reglas fijas de la demo original (respaldo si no hay backend)
function reglasFijas(evento, ronda) {
  if (evento === "pedida") return { accion: "pista", nivel: Math.min(ronda.ayuda + 1, 2), fuente: "respaldo" };
  if (evento === "tiempo") return ronda.ayuda < 1 ? { accion: "pista", nivel: 1, fuente: "respaldo" } : { accion: "esperar", nivel: null, fuente: "respaldo" };
  return { accion: "pista", nivel: Math.min(ronda.errores, 2), fuente: "respaldo" };
}

// Punto único donde el juego pide una decisión al agente
async function decidirAyuda(evento) {
  if (!ronda || ronda.resuelto) return;
  const miRonda = ronda, r = RETOS[actual];
  const d = (await API.decidir({
    escenario_id: r.id, errores: ronda.errores, nivel_ayuda: ronda.ayuda, evento,
    intentadas: ronda.intentadas, aciertos: ronda.aciertos, ultima_accion: ronda.ultimaAccion || null,
    previo,                                                  // cómo le fue en el reto anterior (memoria del agente)
  })) || reglasFijas(evento, ronda);
  if (ronda !== miRonda || ronda.resuelto) return;          // el jugador ya pasó de reto
  ronda.ultimaAccion = d.accion;
  registrar("decision_agente", { evento, accion_agente: d.accion, fuente: d.fuente, pista_tag: (d.nivel !== null && d.nivel !== undefined && d.tag) || "", ganancia: d.ganancia });
  if (d.nivel === null || d.nivel === undefined) {           // esperar o animar
    if (evento === "tiempo" && d.accion === "esperar") { Kalli.cara("feliz"); Voz.decir(r.frase); }
    else Kalli.decir(azar(FRASES.animos), "anima");
    return;
  }
  aplicarAyuda(d.nivel, evento === "pedida" ? "pedida" : "auto_" + evento, { mensaje: d.mensaje, quitar: d.quitar, picto: d.picto });
}