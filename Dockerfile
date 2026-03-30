FROM node:22-alpine

WORKDIR /app

COPY package.json ./

RUN npm install --omit=dev

COPY . .

ENV UPSTREAM_OLLAMA_URL=http://host.docker.internal:11434
ENV PROXY_PORT=11435
ENV LOG_LEVEL=info
ENV BODY_LIMIT_MB=100
ENV REQUEST_TIMEOUT_MS=600000

EXPOSE 11435

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:' + process.env.PROXY_PORT + '/health').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

USER node

CMD ["node", "index.mjs"]
