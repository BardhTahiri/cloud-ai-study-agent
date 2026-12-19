FROM node:22.22.0-bookworm-slim AS client
WORKDIR /client
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
ENV VITE_API_BASE_URL=/api VITE_HOSTED=true
RUN npm run build

FROM python:3.12.12-slim-bookworm AS dependencies
COPY backend/requirements.txt /tmp/
COPY constraints-linux.txt /tmp/
RUN pip install --no-cache-dir -c /tmp/constraints-linux.txt --prefix=/install -r /tmp/requirements.txt

FROM python:3.12.12-slim-bookworm AS web
COPY --from=dependencies /install /usr/local
WORKDIR /app
COPY backend/app backend/app
COPY worker/app worker/app
COPY database/migrations database/migrations
COPY --from=client /client/dist public
RUN mkdir -p storage/uploads && chown -R 10001:10001 storage
ARG REVISION=local
ENV APP_REVISION=$REVISION APP_ENV=production STATIC_DIR=public PYTHONPATH=/app
USER 10001:10001
EXPOSE 8000
CMD ["sh","-c","exec uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
