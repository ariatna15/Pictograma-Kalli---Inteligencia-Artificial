"""BACKEND (FastAPI). Recibe lo que pasa en la pantalla y responde qué hacer.
Ejecutar desde la carpeta PictoViaje/:   uvicorn codigo.backend.main:app --reload
Luego abrir:  http://127.0.0.1:8000
"""
import json
import os
from pathlib import Path
from typing import List, Optional
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from codigo.ia_models.agente import AgenteGuia
from codigo.ia_models.entorno import RAIZ

app = FastAPI(title="PictoChoose")
agente = AgenteGuia()                       # carga la tabla Q una sola vez
LOG = RAIZ / "datos" / "resultados" / "registro_partidas.jsonl"


class Estado(BaseModel):                    # lo que manda el navegador
    escenario_id: str
    errores: int = 0
    nivel_ayuda: int = -1
    evento: str = "error"                   # "error" | "tiempo" | "pedida"
    intentadas: List[str] = []
    aciertos: List[str] = []
    ultima_accion: Optional[str] = None
    previo: int = 0                         # cómo le fue en el reto anterior: 0 bien · 1 regular · 2 le costó


@app.get("/api/retos")
def retos():
    """Escenarios y pictogramas (la fuente única son los JSON de /datos)."""
    esc = json.load(open(RAIZ / "datos" / "escenarios.json", encoding="utf-8"))
    pic = json.load(open(RAIZ / "datos" / "pictogramas.json", encoding="utf-8"))
    return {"pictos": pic, "niveles": esc["niveles"], "retos": esc["retos"], "frases": esc["frases"], "agente_entrenado": agente.entrenado}


# ---------------------------------------------------------------------
# PANEL DE ADMINISTRACIÓN: guardar la configuración de niveles y retos
# Protección: si existe la variable de entorno ADMIN_PIN, se exige ese PIN (cabecera X-Admin-Pin).
# Si no existe, solo se permite guardar desde el mismo computador (localhost).
# ---------------------------------------------------------------------
class Config(BaseModel):
    niveles: dict
    retos: List[dict]


def _autorizar(request: Request, pin: Optional[str]):
    esperado = os.environ.get("ADMIN_PIN")
    if esperado:
        if pin != esperado:
            raise HTTPException(status_code=401, detail="PIN incorrecto")
    elif (request.client.host if request.client else "") not in ("127.0.0.1", "::1", "localhost", "testclient"):
        raise HTTPException(status_code=403, detail="Define ADMIN_PIN en el servidor para guardar desde internet")


def _validar(cfg: dict, pictos: dict):
    ids = set()
    for r in cfg["retos"]:
        rid = r.get("id")
        if not rid or rid in ids:
            raise HTTPException(422, f"Reto con id vacío o repetido: {rid}")
        ids.add(rid)
        if str(r.get("nivel")) not in cfg["niveles"]:
            raise HTTPException(422, f"{rid}: el nivel {r.get('nivel')} no existe")
        for c in r["pregunta"] + r["opciones"] + r["correctos"]:
            if c not in pictos:
                raise HTTPException(422, f"{rid}: pictograma desconocido «{c}»")
        if len(r["opciones"]) < 2:
            raise HTTPException(422, f"{rid}: necesita al menos 2 opciones")
        visibles = [c for c in r["opciones"] if c in r["correctos"]]      # correctas que el jugador puede tocar
        if not visibles:
            raise HTTPException(422, f"{rid}: marca al menos una opción correcta")
        if not 1 <= int(r["cuantos"]) <= len(visibles):
            raise HTTPException(422, f"{rid}: «cuántas elegir» debe estar entre 1 y {len(visibles)} (correctas visibles)")


@app.get("/api/admin/registro")
def admin_registro(request: Request, x_admin_pin: Optional[str] = Header(None)):
    """Últimos eventos de TODAS las partidas (sirve para el monitoreo por nivel del panel)."""
    _autorizar(request, x_admin_pin)
    if not LOG.exists():
        return {"eventos": []}
    eventos = []
    for linea in LOG.read_text(encoding="utf-8").splitlines()[-6000:]:
        try:
            eventos.append(json.loads(linea))
        except ValueError:
            pass
    return {"eventos": eventos}


@app.get("/api/admin/estado")
def admin_estado():
    return {"requiere_pin": bool(os.environ.get("ADMIN_PIN"))}


@app.post("/api/admin/config")
def admin_guardar(cfg: Config, request: Request, x_admin_pin: Optional[str] = Header(None)):
    _autorizar(request, x_admin_pin)
    ruta = RAIZ / "datos" / "escenarios.json"
    esc = json.load(open(ruta, encoding="utf-8"))
    pic = json.load(open(RAIZ / "datos" / "pictogramas.json", encoding="utf-8"))
    nuevo = cfg.model_dump() if hasattr(cfg, "model_dump") else cfg.dict()
    _validar(nuevo, pic)
    esc["niveles"], esc["retos"] = nuevo["niveles"], nuevo["retos"]
    (RAIZ / "datos" / "escenarios.json.bak").write_text(ruta.read_text(encoding="utf-8"), encoding="utf-8")
    ruta.write_text(json.dumps(esc, ensure_ascii=False, indent=1), encoding="utf-8")
    agente.recargar()                       # el agente usa los retos nuevos sin reiniciar
    return {"ok": True, "retos": len(esc["retos"])}


@app.post("/api/agente/decidir")
def decidir(e: Estado):
    datos = e.model_dump() if hasattr(e, "model_dump") else e.dict()   # pydantic 2 o 1
    return agente.decidir(**datos)


@app.post("/api/registro")
def registro(evento: dict):
    """Guarda cada evento de la partida (sirve para CRISP-DM y para el panel del educador)."""
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(evento, ensure_ascii=False) + "\n")
    return {"ok": True}


# Debe ir al final: sirve la carpeta frontend como página principal.
app.mount("/", StaticFiles(directory=RAIZ / "codigo" / "frontend", html=True), name="frontend")
