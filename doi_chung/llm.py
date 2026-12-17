"""LLM client for local agy-byom Gemini-compatible gateway."""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request

from .models import GenerationResult


class LLMClient:
    def __init__(
        self,
        base_url: str | None = None,
        model: str | None = None,
        temperature: float = 0.0,
        max_output_tokens: int = 4096,
        timeout: int = 180,
        max_retries: int = 3,
    ) -> None:
        self.base_url = (base_url or os.environ.get("LLM_BASE_URL", "http://127.0.0.1:24180")).rstrip("/")
        self.model = model or os.environ.get("LLM_MODEL", "deepseek-v4.1-flash")
        self.temperature = temperature
        self.max_output_tokens = max_output_tokens
        self.timeout = timeout
        self.max_retries = max_retries
        self.api_key = os.environ.get("LLM_API_KEY") or os.environ.get("GEMINI_API_KEY")

    def generate(self, prompt: str) -> GenerationResult:
        url = f"{self.base_url}/v1beta/models/{self.model}:generateContent"
        body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": self.temperature,
                "maxOutputTokens": self.max_output_tokens,
            },
        }
        data = json.dumps(body).encode("utf-8")
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["x-goog-api-key"] = self.api_key

        last_error = None
        for attempt in range(self.max_retries):
            start = time.perf_counter()
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    payload = json.loads(resp.read().decode("utf-8"))
                latency_ms = (time.perf_counter() - start) * 1000.0
                parts = []
                candidates = payload.get("candidates") or []
                finish_reason = ""
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    finish_reason = candidates[0].get("finishReason", "")
                text = "".join(p.get("text", "") for p in parts).strip()
                usage = payload.get("usageMetadata") or {}
                model_version = payload.get("modelVersion") or self.model
                return GenerationResult(
                    answer=text,
                    prompt_tokens=int(usage.get("promptTokenCount", 0)),
                    completion_tokens=int(usage.get("candidatesTokenCount", 0)),
                    total_tokens=int(usage.get("totalTokenCount", 0)),
                    latency_ms=latency_ms,
                    model_version=model_version,
                    finish_reason=finish_reason,
                )
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
                last_error = str(exc)
                if attempt < self.max_retries - 1:
                    time.sleep(1.5 * (attempt + 1))
        return GenerationResult(answer="", error=last_error or "unknown error")
