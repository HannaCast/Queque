# Build
FROM node:22-alpine AS build
WORKDIR /app

ARG VITE_BASE=/queque/
ARG VITE_API_BASE=/queque-api

ENV VITE_BASE=$VITE_BASE \
    VITE_API_BASE=$VITE_API_BASE

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Serve
FROM nginx:1.27-alpine
COPY deploy/nginx/frontend.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
