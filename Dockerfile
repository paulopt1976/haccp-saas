FROM node:22-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# ROOT_DOMAIN é lido também em tempo de build (proxy e next.config)
ARG ROOT_DOMAIN
ENV ROOT_DOMAIN=$ROOT_DOMAIN
RUN npm run build
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate.mjs && npm start"]
