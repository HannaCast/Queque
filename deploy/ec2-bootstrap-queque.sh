#!/usr/bin/env bash
# Ejecutar en el EC2 (ubuntu) cuando SSH funcione.
# Despliega Queque test en enviroment_default y actualiza nginx nadyta.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/Nadia05Sa/Queque.git}"
BRANCH="${BRANCH:-develop}"
APP_DIR="${APP_DIR:-$HOME/queque}"
NGINX_CONF="${NGINX_CONF:-$HOME/enviroment/nginx/default.conf}"
ENV_FILE="${ENV_FILE:-$HOME/queque-env-test.env}"

echo "==> Clone/update $REPO_URL ($BRANCH)"
if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" fetch origin
  git -C "$APP_DIR" checkout "$BRANCH"
  git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
else
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  cp "$APP_DIR/deploy/.env.example" "$ENV_FILE"
  echo "Creado $ENV_FILE — ajusta QUEQUE_CORS/TOKEN si hace falta."
fi

echo "==> Build + up (compose test)"
cd "$APP_DIR"
docker build -f backend/Dockerfile -t queque-api:test .
docker build -f frontend/Dockerfile \
  --build-arg VITE_BASE=/queque/ \
  --build-arg VITE_API_BASE=/queque-api \
  -t queque-frontend:test .
export QUEQUE_API_IMAGE=queque-api:test
export QUEQUE_FRONT_IMAGE=queque-frontend:test
export COMPOSE_PROJECT_NAME=queque-test
docker compose --env-file "$ENV_FILE" -p "$COMPOSE_PROJECT_NAME" \
  -f deploy/docker-compose.test.yml up -d

echo "==> Patch nginx locations /queque"
if [[ -f "$NGINX_CONF" ]] && ! grep -q 'location /queque/' "$NGINX_CONF"; then
  python3 - <<'PY'
from pathlib import Path
path = Path.home() / "enviroment/nginx/default.conf"
text = path.read_text()
snippet = """
    # Frontend Queque
    location /queque/ {
        proxy_pass http://queque-frontend:80/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /queque {
        return 301 /queque/;
    }

    # Backend Queque (FastAPI /api)
    location /queque-api/ {
        proxy_pass http://queque-api:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /queque-api {
        return 301 /queque-api/;
    }
"""
marker = "    location = /pmng-api {"
if marker in text and "location /queque/" not in text:
    # insert after pmng-api redirect block end: find closing of that location then next blank
    idx = text.find(marker)
    end = text.find("    }", idx)
    end = text.find("\n", end) + 1
    text = text[:end] + "\n" + snippet + text[end:]
    path.write_text(text)
    print("nginx patched")
else:
    print("nginx already has /queque or marker missing; skip")
PY
  docker exec nginx nginx -t && docker exec nginx nginx -s reload || docker restart nginx
else
  echo "Nginx conf no encontrado o ya tiene /queque — revisa $NGINX_CONF"
fi

echo "==> Smoke"
docker ps --format 'table {{.Names}}\t{{.Status}}' | grep -E 'queque|nginx|pmng' || true
curl -sk -o /dev/null -w "queque=%{http_code}\n" https://nadyta.duckdns.org/queque/ || true
curl -sk -o /dev/null -w "queque-api=%{http_code}\n" https://nadyta.duckdns.org/queque-api/ || true
echo "Listo."
