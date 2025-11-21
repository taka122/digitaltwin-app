# Digital Twin App Starter

Opinionated starter for a digital twin / ops control plane:
- Frontend: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- API: Route Handlers under `/app/api/**`
- DB/ORM: MongoDB via Prisma
- ML: Python + scikit-learn (local training & batch inference)
- LLM: OpenAI API for weekly summary & plan generation

## Quickstart
1) Install JS deps: `npm install`
2) Copy env template: `cp .env.example .env` and fill `DATABASE_URL`, `OPENAI_API_KEY`, optional `ML_MODEL_PATH`. 初期は `USE_MOCK_LLM=true` のままでOK（フロント動作確認用）。
3) (Docker) Start Mongo DB: `docker compose up -d mongo`
4) Sync Prisma schema: `npm run prisma:push`
5) Dev server: `npm run dev` -> http://localhost:3000
6) Check wiring: `curl http://localhost:3000/api/health`

## API surface
- `GET /api/health` - checks Prisma/Mongo connectivity and `OPENAI_API_KEY` presence.
- `GET /api/logs?limit=25&level=info` - list recent logs (limit <= 100).
- `POST /api/logs` - ingest a log entry:  
  ```bash
  curl -X POST http://localhost:3000/api/logs \
    -H "Content-Type: application/json" \
    -d '{"level":"info","message":"edge node synced","source":"ingest","payload":{"node":"alpha"}}'
  ```
- `POST /api/llm/summary` - OpenAI-backed weekly summary + plan from stored logs:  
  ```bash
  curl -X POST http://localhost:3000/api/llm/summary \
    -H "Content-Type: application/json" \
    -d '{"days":7,"limit":40}'
  ```

## Prisma + MongoDB
- Schema lives at `prisma/schema.prisma` (Log model with level/message/payload).
- Generate client: `DATABASE_URL="mongodb://localhost:27017/digitaltwin" npm run prisma:generate`
- Push schema: `npm run prisma:push`
- Explore data: `npm run prisma:studio`

## LLM setup
- Set `OPENAI_API_KEY` in `.env`.
- Route `/api/llm/summary` uses `gpt-4o-mini` by default and consumes recent logs via Prisma.
- `USE_MOCK_LLM=true` でダミー応答を返します（本番は false/削除し、OPENAI_API_KEY をセット）。

## Docker (MongoDB)
- 起動: `docker compose up -d mongo`
- 停止: `docker compose down`（ボリューム保持） / `docker compose down -v`（データ削除）
- 接続文字列: `mongodb://admin:admin@localhost:27017/digitaltwin?authSource=admin` （`.env` の DATABASE_URL に設定済み）
- ヘルスチェックは自動で走るので、`docker ps` で `healthy` を確認

## Python / ML workflow (local)
```
python -m venv ml/.venv
source ml/.venv/bin/activate  # or .\\ml\\.venv\\Scripts\\activate on Windows
pip install -r ml/requirements.txt

# Train baseline model (uses sklearn diabetes dataset)
npm run ml:train  # or python ml/train.py --model-path ml/artifacts/model.joblib

# Batch inference (uses sample data if --input is omitted)
npm run ml:batch  # or python ml/batch_infer.py --input your.csv --output ml/artifacts/preds.csv
```
- Artifacts are stored under `ml/artifacts` (gitignored). Override path with `ML_MODEL_PATH`.
- `ml/batch_infer.py` expects columns matching the saved model's feature names (defaults to diabetes dataset features).

## Frontend
- Landing page at `src/app/page.tsx` highlights stack, runbook, curl snippets, and includes an interactive「ログ集計→LLMサマリ」カード（`USE_MOCK_LLM` でダミー応答可）。
- Tailwind is configured; use the `@/*` import alias for app code.
