FROM node:24-slim AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY motor/ motor/
COPY laboratorio/ laboratorio/
COPY streamlit_app.py ./
COPY --from=frontend /build/dist frontend/dist/
CMD ["sh", "-c", "python -m laboratorio.init_db && exec python -m uvicorn laboratorio.api:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
