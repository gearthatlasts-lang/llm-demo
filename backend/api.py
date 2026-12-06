import json
import os
import urllib.error
import urllib.request
from flask import Flask, request, jsonify

app = Flask(__name__)

NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
NVIDIA_MODELS_URL = "https://integrate.api.nvidia.com/v1/models"
DEFAULT_NVIDIA_MODEL = "nvidia/llama-3.3-nemotron-super-49b-v1.5"
API_PORT = int(os.environ.get("PORT", 5180))

_NON_CHAT_KEYWORDS = (
    "embed", "rerank", "guard", "shield", "parse", "ocr",
    "image", "whisper", "tts", "asr", "retriever", "clip",
    "vila", "cosmos", "sdxl", "flux", "safety",
)
_PREFERRED_MODEL_KEYWORDS = (
    "llama-3.3", "llama-4", "nemotron", "qwen", "mistral", "deepseek", "gemma",
)
_resolved_model = None


def select_chat_model(api_key, exclude=None):
    """Fetch available NVIDIA NIM models and pick an active chat model ID."""
    req = urllib.request.Request(
        NVIDIA_MODELS_URL,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Accept": "application/json",
        },
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = json.loads(resp.read().decode("utf-8"))

    candidates = [
        m.get("id") for m in (body.get("data") or [])
        if m.get("id") and m.get("id") != exclude
        and not any(bad in m["id"].lower() for bad in _NON_CHAT_KEYWORDS)
    ]
    for keyword in _PREFERRED_MODEL_KEYWORDS:
        for model_id in candidates:
            if keyword in model_id.lower():
                return model_id
    return candidates[0] if candidates else None


def call_nvidia_nim(prompt, api_key, model=DEFAULT_NVIDIA_MODEL):
    """Send a chat completion request to NVIDIA NIM and return the assistant text."""
    payload = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 1024,
        "temperature": 0.2,
    }).encode("utf-8")

    req = urllib.request.Request(
        NVIDIA_API_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=60) as resp:
        body = json.loads(resp.read().decode("utf-8"))

    choices = body.get("choices") or []
    if not choices:
        return "No response content found."
    return choices[0].get("message", {}).get("content") or "No response content found."

@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    return response

@app.route('/api/LLM/generate', methods=['POST'])
def generate_response():
    data = request.get_json(silent=True) or {}
    prompt = data.get('prompt')

    if not prompt:
        return jsonify({"error": "Prompt is required"}), 400

    api_key = os.environ.get("NVIDIA_API_KEY")
    if not api_key:
        return jsonify({"error": "NVIDIA_API_KEY environment variable is not set."}), 500

    global _resolved_model
    explicit_model = os.environ.get("NVIDIA_MODEL")
    model = explicit_model or _resolved_model or DEFAULT_NVIDIA_MODEL

    try:
        llm_message = call_nvidia_nim(prompt, api_key, model=model)
        return jsonify({"message": llm_message}), 200
    except urllib.error.HTTPError as e:
        if e.code in (404, 410) and not explicit_model:
            try:
                fallback_model = select_chat_model(api_key, exclude=model)
                if fallback_model:
                    _resolved_model = fallback_model
                    llm_message = call_nvidia_nim(prompt, api_key, model=fallback_model)
                    return jsonify({"message": llm_message}), 200
            except urllib.error.HTTPError as retry_err:
                e = retry_err
        error_body = e.read().decode("utf-8", errors="replace")
        print(f"NVIDIA NIM HTTP Error ({e.code}): {error_body}")
        return jsonify({"error": f"NVIDIA NIM error ({e.code}): {error_body}"}), 500
    except Exception as e:
        print(f"Error calling NVIDIA NIM API: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Note: In a real deployment, use a proper WSGI server like Gunicorn
    app.run(debug=True, port=API_PORT)