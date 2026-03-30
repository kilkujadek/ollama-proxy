# Ollama Non-Streaming Proxy

A lightweight reverse proxy designed to force non-streaming responses from Ollama, regardless of client settings. This is particularly useful for tools that struggle with streaming or when a consistent JSON response is required.

## Purpose

Ollama's REST API enables streaming by default. While most clients can request `stream: false`, some tools or integrations might not provide this option or might behave inconsistently. This proxy intercepts requests to LLM endpoints and ensures that `stream` is always set to `false` before forwarding the request to the upstream Ollama server.

## Features

- **Forced Non-Streaming:** Automatically overrides or adds `"stream": false` to LLM requests.
- **Protocol Compatibility:** Supports native Ollama endpoints, OpenAI-compatible endpoints, and Anthropic-compatible endpoints.
- **Transparent Passthrough:** Non-LLM requests (e.g., model listing, pulling, embeddings) are forwarded without modification.
- **High Performance:** Built with Node.js and Fastify for minimal overhead.
- **Configurable:** Easy to tune via environment variables.
- **Robustness:** Handles large request bodies (up to 100MB by default) and long timeouts (10 minutes).

## Architecture

The proxy sits between your client (e.g., `claude-code`, `Open WebUI`, custom scripts) and the Ollama server.

```text
Client  ──>  Ollama Proxy (Port 11435)  ──>  Ollama Server (Port 11434)
```

## Configuration

The following environment variables can be used to configure the proxy:

| Variable | Default | Description |
|----------|---------|-------------|
| `UPSTREAM_OLLAMA_URL` | `http://host.docker.internal:11434` | The URL of the upstream Ollama server. |
| `PROXY_PORT` | `11435` | The port the proxy will listen on. |
| `LOG_LEVEL` | `info` | Logging level (`info`, `debug`, `error`). |
| `BODY_LIMIT_MB` | `100` | Maximum request body size in Megabytes. |
| `REQUEST_TIMEOUT_MS` | `600000` | Request timeout in milliseconds (default 10 minutes). |

## Usage

### Using Docker Compose

1. Clone the repository.
2. Adjust `docker-compose.yml` if necessary (e.g., to match your Ollama service name or network).
3. Start the proxy:

```bash
docker-compose up -d
```

The proxy will be available at `http://localhost:11435`.

### Native Installation

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the proxy:
   ```bash
   npm start
   ```

## Supported Endpoints

The proxy intercepts and modifies requests to the following paths:
- `POST /api/chat`
- `POST /api/generate`
- `POST /v1/chat/completions`
- `POST /v1/responses`
- `POST /v1/messages`

All other methods and paths are passed through 1:1 to the upstream server.

## Health Check

The proxy provides a health check endpoint:
- `GET /health`

Example response:
```json
{
  "ok": true,
  "upstream": "http://ollama:11434"
}
```

## Testing

A `test_proxy.sh` script is provided to verify the proxy's behavior. It tests:
1. Forced non-streaming when `stream: true` is sent.
2. Forced non-streaming when `stream` is omitted.
3. Passthrough for non-LLM endpoints (e.g., `/api/tags`).

Run the tests:
```bash
./test_proxy.sh
```
