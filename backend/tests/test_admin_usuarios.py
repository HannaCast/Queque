"""CRUD de usuarios para SuperAdmin."""
from app import auth
from tests.conftest import CONTRASENA_PRUEBA, crear_y_entrar


def test_solo_admin_gestiona_usuarios(cfg, con):
    consulta = crear_y_entrar(cfg, con, "consulta")
    assert consulta.get("/api/admin/usuarios").status_code == 403
    coord = crear_y_entrar(cfg, con, "coordinador")
    assert coord.get("/api/admin/usuarios").status_code == 403


def test_admin_crea_lista_y_actualiza_usuarios(cfg, con):
    admin = crear_y_entrar(cfg, con, "admin")
    r = admin.post("/api/admin/usuarios", json={
        "correo": "nueva@utez.edu.mx",
        "nombre": "Nueva",
        "contrasena": CONTRASENA_PRUEBA,
        "rol": "consulta",
    })
    assert r.status_code == 201, r.text
    creada = r.json()
    assert creada["correo"] == "nueva@utez.edu.mx" and creada["activo"] is True

    lista = admin.get("/api/admin/usuarios").json()
    assert any(u["correo"] == "nueva@utez.edu.mx" for u in lista)

    r = admin.patch(f"/api/admin/usuarios/{creada['id']}", json={"nombre": "Nueva R.", "rol": "coordinador"})
    assert r.status_code == 200 and r.json()["nombre"] == "Nueva R." and r.json()["rol"] == "coordinador"

    r = admin.patch(f"/api/admin/usuarios/{creada['id']}", json={"activo": False})
    assert r.status_code == 200 and r.json()["activo"] is False


def test_admin_no_puede_desactivarse(cfg, con):
    admin = crear_y_entrar(cfg, con, "admin")
    yo = admin.get("/api/auth/yo").json()
    r = admin.patch(f"/api/admin/usuarios/{yo['id']}", json={"activo": False})
    assert r.status_code == 422 and "propia cuenta" in r.json()["detail"]


def test_cambiar_contrasena_cierra_sesiones(cfg, con):
    from fastapi.testclient import TestClient

    from app.main import crear_app

    admin = crear_y_entrar(cfg, con, "admin")
    auth.crear_usuario(con, "otra@x.mx", "Otra", CONTRASENA_PRUEBA, "consulta")
    uid = con.execute("SELECT id FROM usuarios WHERE correo = 'otra@x.mx'").fetchone()[0]
    otra = TestClient(crear_app(cfg))
    assert otra.post("/api/auth/login", json={"correo": "otra@x.mx", "contrasena": CONTRASENA_PRUEBA}).status_code == 200
    assert otra.get("/api/auth/yo").status_code == 200
    assert admin.patch(f"/api/admin/usuarios/{uid}", json={"contrasena": "clave-nueva-99"}).status_code == 200
    assert otra.get("/api/auth/yo").status_code == 401
