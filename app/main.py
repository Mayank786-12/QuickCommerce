import json, os
from typing import Literal
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from . import catalog, llm

load_dotenv()
app = FastAPI(title="QuickCommerce AI")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
                                      allow_origin_regex=r"https://quickcommerce-(seven|[a-z0-9-]+-mayank786-12s-projects)\.vercel\.app",
                   allow_methods=["*"], allow_headers=["*"])

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)

class Chat(BaseModel):
    mode: Literal["shopping assistant", "catalogue copilot"]
    messages: list[Message] = Field(min_length=1, max_length=20)

@app.get("/api/products")
def products():
    return catalog.PRODUCTS

@app.post("/api/chat")
async def chat(req: Chat):
    found = catalog.search([m.content for m in req.messages if m.role == "user"] or [""])
    name, _ = llm.provider()
    if name == "demo":
        lines = [f"• {p['name']} (${p['price']}, {p['rating']}★): {p['description']}. Reviews: {'; '.join(p['reviews'])}." for p in found]
        reply = "Demo mode (no API key, keyword matching):\n" + ("\n".join(lines) or "No matching products in the demo catalogue.")
    else:
        try:
            reply = await llm.generate(llm.SYSTEM.format(mode=req.mode, data=json.dumps(catalog.PRODUCTS)), [m.model_dump() for m in req.messages])
        except (httpx.HTTPError, KeyError, IndexError):
            raise HTTPException(502, f"The {name} request failed. Check the key, model and quota.")
    return {"reply": reply, "products": found, "provider": name}
