# QuickCommerce AI (core build, demo data)
Structure: backend/app/{main,llm,catalog}.py, frontend/src/{main.jsx,index.css}

Backend (from backend/):  pip install -r requirements.txt; cp .env.example .env; uvicorn app.main:app --reload
Frontend (from frontend/): npm install; cp .env.example .env; npm run dev

Keys go only in backend/.env. LLM_PROVIDER=gemini|openai. Without a key, chat runs in labelled demo mode.
Optional: GEMINI_MODEL, OPENAI_MODEL.

API: GET /api/products; POST /api/chat {mode: "shopping assistant"|"catalogue copilot", messages:[{role,content}]}; docs at /docs.

Test: ask "running shoes under $150", then "under $100"; try sort, search and cart.

Render: root dir backend; build `pip install -r requirements.txt`; start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; set keys and CORS_ORIGINS=<Vercel URL>.
Vercel: root dir frontend; preset Vite; set VITE_API_URL=<Render URL>.

Not built yet: MongoDB, ChromaDB/embeddings/RAG, tool calling, saved chat history, product detail page, filter panel, comparison table, settings, router, photos.
