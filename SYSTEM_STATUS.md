# MasterBuilder / Chamberlain — SYSTEM STATUS FILE
# Last updated: 2026-02-22
# READ THIS FIRST in every new session before touching any code
# ================================================================

## VERIFIED WORKING (tested live 2026-02-22)
- Backend FastAPI: http://localhost:8000  → /api/health returns 200
- Agentic Chat: POST /api/chat → Chamberlain pulls real DB, returns live project data
- Memory (Cognito): app/memory.py wired into /api/chat — seeds on startup, extracts from conversations
- Whisper STT: POST /api/voice/transcribe — singleton model, faster-whisper
- Esticore: /api/esticore/costs, /api/esticore/quick-estimate (Claude Haiku)
- Nexus: /api/nexus/* — vault upload, question engine, assembly engine, proof pack
- All CRUD endpoints: projects, tasks, rfis, change orders, time, safety, plans, employees, materials, submittals, daily reports, estimates
- Frontend build: cd D:\INSTALLSURE\frontend && npm run build → builds clean

## FILE LOCATIONS
- Backend:    D:\INSTALLSURE\backend\
- Frontend:   D:\INSTALLSURE\frontend\
- Main API:   D:\INSTALLSURE\backend\app\main.py  (1931 lines)
- Models:     D:\INSTALLSURE\backend\app\models.py
- Memory:     D:\INSTALLSURE\backend\app\memory.py  (Cognito)
- Esticore:   D:\INSTALLSURE\backend\app\esticore.py
- Nexus:      D:\INSTALLSURE\backend\app\nexus.py
- Chamberlain module: D:\INSTALLSURE\backend\app\chamberlain.py (separate RAG module)
- DB:         D:\INSTALLSURE\backend\data\masterbuilder.db  (SQLite, auto-created)
- .env:       D:\INSTALLSURE\backend\.env

## HOW TO START EVERYTHING
1. Backend:   cd /d D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
2. Frontend:  cd /d D:\INSTALLSURE\frontend && npm run dev  (dev) OR npm run build (prod)
3. Ollama:    ollama serve  (if not running)
4. Verify:    curl http://localhost:8000/api/health

## KNOWN ARCHITECTURE DECISIONS
- /api/chat  → AGENTIC version (uses Claude tool-use to query DB directly, 6-loop max)
- /api/chat/simple → non-agentic fallback (context injection only)
- /api/chat/v2 → RAG version (vector store search + live DB)
- All three return {"response": ..., "reply": ...} so frontend handles any
- Frontend reads: res.data.reply || res.data.response
- session_id stored in window.__chamberlainSession (persists tab session)
- Cognito memory injects into every /api/chat call via recall_all_for_context()
- Memory auto-extracts from conversations via extract_and_store_memories()
- Whisper: singleton _whisper_model (loaded once, reused — NOT per-request)
- OLLAMA_MODEL env var: defaults to llama3.2:latest

## ELEVENLABS STATUS
- ElevenLabs Chrome extension: active in Claude.ai browser — affects ONLY Claude.ai TTS
- ElevenLabs Python SDK: NOT installed in venv (pip install elevenlabs to add)
- Current TTS in Chamberlain UI: browser SpeechSynthesisUtterance (built-in, free, works)
- Whisper STT: fully wired and tested
- To add ElevenLabs to MasterBuilder: pip install elevenlabs, add ELEVENLABS_API_KEY to .env,
  add /api/tts endpoint that calls elevenlabs.generate(), update frontend to call it

## FRONTEND PAGE MAP (App.jsx ~3839 lines)
- dashboard, projects, tasks, rfis, changeorders, submittals, time, safety,
  estimating, plans, employees, materials, accounting, reports, photos, visual,
  training, messaging, video, chat
- All pages implemented. No stubs.
- Chamberlain floating widget: always visible, bottom-right
- Voice: MediaRecorder → /api/voice/transcribe → sendMessage()
- Proactive insight: setPageContext() → POST /api/chamberlain/insight

## WHAT IS DONE
[X] All 20 frontend pages built
[X] Backend: 50+ API routes
[X] Agentic Chamberlain chat (tool-use, reads live DB)
[X] Cognito persistent memory (seeded defaults, auto-extracts from chat)
[X] Whisper STT (faster-whisper singleton)
[X] Esticore (cost DB + AI quick estimate)
[X] Nexus phase 1 (vault, questions, assembly engine, proof pack)
[X] Voice recording in Chamberlain widget
[X] Project context injection into all AI calls
[X] Daily reports, safety, time tracking, plans/blueprints with tags

## WHAT IS OPTIONAL / FUTURE
[ ] PostgreSQL migration (SQLite works fine for current scale)
[ ] ElevenLabs TTS (replace browser SpeechSynthesis for better voice quality)
[ ] Push notifications (WebSocket or SSE)
[ ] Mobile app
[ ] QuickBooks integration
[ ] DigitalOcean deployment (droplet: 159.203.138.98, deploy at D:\INSTALLSURE\deploy\)

## CHAMBERLAIN VOICE PIPELINE (END TO END)
1. User clicks mic button in floating widget
2. MediaRecorder captures audio/webm
3. On stop: POST /api/voice/transcribe (faster-whisper → text)
4. Text fed to sendMessage()
5. POST /api/chat with message + context + session_id
6. Chamberlain agentic loop queries DB tools
7. Response returns {"reply": "...", "response": "..."}
8. Frontend displays in chat, optionally speaks via SpeechSynthesisUtterance

## DO NOT REBUILD THESE — THEY WORK
- main.py agentic chat structure
- memory.py Cognito module
- models.py schema
- ChatIn pydantic model (accepts session_id, project_id as str, use_local_llm bool)
- Whisper singleton pattern
- Frontend res.data.reply || res.data.response pattern

## IF BACKEND WON'T START
1. cd /d D:\INSTALLSURE\backend
2. venv\Scripts\python.exe D:\INSTALLSURE\test_import.py  ← finds import errors
3. Check uvicorn.log for traceback
4. Common fix: pycache stale → rmdir /s /q app\__pycache__ then restart

## IF CHAT RETURNS ERRORS
1. Check ANTHROPIC_API_KEY in .env (current key is set)
2. CHAMBERLAIN_SYSTEM has .format() placeholders — {date} and {context} MUST be provided
3. test_chat.py at D:\INSTALLSURE\test_chat.py → run to verify end-to-end
