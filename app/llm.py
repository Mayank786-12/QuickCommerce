import os, httpx
SYSTEM = ("You are a {mode}. Use only the DEMO catalogue JSON below; never invent prices, specs, stock or reviews. "
          "Say when information is missing. Explain your reasoning briefly. Prices are USD.\n{data}")

def provider():
    name = os.getenv("LLM_PROVIDER", "gemini")
    key = os.getenv("OPENAI_API_KEY" if name == "openai" else "GEMINI_API_KEY")
    return (name, key) if key else ("demo", None)

async def generate(system, history):
    name, key = provider()
    async with httpx.AsyncClient(timeout=40) as c:
        if name == "openai":
            r = await c.post("https://api.openai.com/v1/chat/completions", headers={"Authorization": f"Bearer {key}"},
                json={"model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"), "messages": [{"role": "system", "content": system}, *history]})
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        r = await c.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", headers={"x-goog-api-key": key},
            json={"systemInstruction": {"parts": [{"text": system}]},
                  "contents": [{"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]} for m in history]})
        r.raise_for_status()
        return r.json()["candidates"][0]["content"]["parts"][0]["text"]
