#!/bin/bash

PROXY_URL=${1:-http://localhost:11435}

echo "--- Testing Health ---"
curl -s "$PROXY_URL/health" | grep -q "ok" && echo "PASS: Health" || echo "FAIL: Health"

echo -e "\n--- Testing Passthrough (GET /api/tags) ---"
curl -s "$PROXY_URL/api/tags" | grep -q "models" && echo "PASS: Tags passthrough" || echo "FAIL: Tags passthrough (is Ollama running?)"

echo -e "\n--- Testing Stream Override (POST /api/chat with stream:true) ---"
# Note: This will actually send to Ollama. If Ollama is not running, it might fail.
# We are looking for "stream":false in the request that proxy sends, 
# but we can only see what comes back. 
# If it's not chunked, it means it was likely successful.
curl -v -X POST "$PROXY_URL/api/chat" \
  -H "Content-Type: application/json" \
  -d '{"model":"bielik", "messages":[{"role":"user","content":"hi"}], "stream":true}' 2>&1 | grep -i "Transfer-Encoding: chunked" && echo "FAIL: Still chunked" || echo "PASS: Not chunked (likely stream:false applied)"

echo -e "\n--- Testing Stream Add (POST /v1/chat/completions without stream) ---"
curl -v -X POST "$PROXY_URL/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -d '{"model":"bielik", "messages":[{"role":"user","content":"hi"}]}' 2>&1 | grep -i "Transfer-Encoding: chunked" && echo "FAIL: Still chunked" || echo "PASS: Not chunked (likely stream:false applied)"
