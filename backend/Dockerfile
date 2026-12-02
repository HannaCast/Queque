FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    QUEQUE_DATOS=/datos \
    QUEQUE_CONTRATO=/contrato \
    QUEQUE_ANALIZADOR=falso

COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY backend/app /app/app
COPY contrato /contrato

RUN useradd --create-home --uid 10001 queque \
    && mkdir -p /datos/archivos \
    && chown -R queque:queque /datos /app

USER queque
EXPOSE 8000

CMD ["uvicorn", "app.main:crear_app", "--factory", "--host", "0.0.0.0", "--port", "8000"]
