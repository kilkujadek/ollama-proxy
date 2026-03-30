import Fastify from 'fastify';
import replyFrom from '@fastify/reply-from';

const UPSTREAM_URL = process.env.UPSTREAM_OLLAMA_URL || 'http://host.docker.internal:11434';
const PORT = parseInt(process.env.PROXY_PORT || '11435', 10);
const BODY_LIMIT = parseInt(process.env.BODY_LIMIT_MB || '100', 10) * 1024 * 1024;
const TIMEOUT = parseInt(process.env.REQUEST_TIMEOUT_MS || '600000', 10);
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

const LLM_PATHS = [
  '/api/chat',
  '/api/generate',
  '/v1/chat/completions',
  '/v1/responses',
  '/v1/messages',
];

const fastify = Fastify({
  logger: {
    level: LOG_LEVEL,
    transport: LOG_LEVEL === 'debug' ? { target: 'pino-pretty' } : undefined,
  },
  bodyLimit: BODY_LIMIT,
  // Increase global Fastify timeouts
  connectionTimeout: TIMEOUT,
  keepAliveTimeout: TIMEOUT,
  requestTimeout: TIMEOUT,
});

fastify.register(replyFrom, {
  base: UPSTREAM_URL,
  // Configure underlying undici (default in Fastify 5)
  undici: {
    headersTimeout: TIMEOUT,
    bodyTimeout: TIMEOUT,
    connectTimeout: 30000, // 30s to connect
  },
});

// Health check
fastify.get('/health', async (request, reply) => {
  return { ok: true, upstream: UPSTREAM_URL };
});

// Intercept and modify LLM requests
LLM_PATHS.forEach((path) => {
  fastify.post(path, async (request, reply) => {
    const body = request.body;

    if (body && typeof body === 'object') {
      const originalStream = body.stream;
      body.stream = false;

      if (originalStream !== false) {
        request.log.info({ path, originalStream }, 'Overriding stream: true to false');
      }
    }

    // Direct timeout option in reply.from
    return reply.from(path, { 
      body,
      timeout: TIMEOUT
    });
  });
});

// Catch-all passthrough for all other methods and paths
fastify.all('/*', async (request, reply) => {
  return reply.from(request.url, {
    timeout: TIMEOUT
  });
});

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`Ollama Proxy listening on port ${PORT}`);
    console.log(`Proxying to upstream: ${UPSTREAM_URL}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
