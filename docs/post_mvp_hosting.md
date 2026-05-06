# Post-MVP Hosting Plan

Status: planning note  
Audience: builder + platform engineer  
Scope: post-MVP hosted deployment, public sharing, and optional cloud-backed libraries  
Last pricing/context check: 2026-04-20

> **Current-status note:** This is a post-MVP planning note, not implementation guidance. Use `../README.md` and `../specs/` for the current local compiler/render pipeline. Older references below to Rust schemas, parser providers, or hosted storage are long-term/deprecated context unless reintroduced by the active specs.

---

## 1. Purpose

This document sketches how Capoeira Sequencia can become hosted after the local-first MVP.

The current specs deliberately do **not** pick a production host. Phase 1 is local-first, offline-first, no accounts, no cloud dependency, and flat JSON on disk. Later phases introduce the real hosting pressure: public share URLs, embeddable rendered sequences, optional accounts, cloud-backed saved libraries, hosted parser providers, heavier exports, and eventually authoring/video pipelines.

The goal here is not to lock a vendor too early. The goal is to name the infrastructure components so the MVP interfaces evolve in a deployable direction.

---

## 2. Historical Constraints To Revalidate

The list below is preserved from an older MVP spec pack. Revalidate each item against `../specs/` before treating it as current.

- MVP runs locally and offline after setup.
- The app must not depend on cloud services for core Phase 1 behavior.
- Rust `schema-types` remains the contract source of truth.
- Browser motion/rhythm runtime is TypeScript, golden-tested against Rust CLIs.
- `StorageBackend` is the persistence seam: flat JSON now, cloud later.
- `LLMProvider` is the parser-provider seam: Ollama now, hosted providers later.
- `Renderer` and `AudioBackend` stay swappable.
- Beat_Clock remains the single timing source in local and hosted modes.
- Hosted public sharing is post-MVP, not an MVP requirement.
- Accounts and cloud sync are not MVP features; if introduced later, they must sit around the existing local-first model rather than replace it.

---

## 3. Hosted Product Modes

### Mode A: Public Demo

Lowest risk, likely first hosted version.

- Static frontend is public.
- API may be read-only or limited.
- Content bundle is public and versioned.
- User can type prompts using a hosted parser only if cost controls are in place.
- Saves remain local browser/local file export.
- Public examples are prebuilt fixtures, not arbitrary user-hosted content.

This is the portfolio demo mode.

### Mode B: Shareable Sequences

First real hosted product mode.

- Users can publish a sequence snapshot.
- Published sequence gets a public URL and optional embed.
- Public snapshots are immutable by default.
- Private local library and public published sequence are separate concepts.
- Exported clips can be stored and served from object storage/CDN.

This can exist before full user accounts if publishing is gated by admin or signed upload links.

### Mode C: Cloud Library

Full hosted app mode.

- Optional accounts.
- Saved sequences sync across machines.
- User corrections become cloud-backed eval/corpus data.
- Library import/export remains available so local-first users are not trapped.
- Public/private sharing controls exist.

This is where auth, DB migrations, abuse controls, and billing guardrails become real.

### Mode D: Hosted Authoring / Processing

Later, heavier mode.

- Export worker handles deterministic rendering and muxing.
- Pose estimation / video ingestion jobs run asynchronously.
- ML/style pipelines may run in batch.
- Human review gates still protect ontology and move correctness.

This is not the first hosted target.

---

## 4. Infrastructure Components

### 4.1 Frontend Hosting

Responsibilities:

- Host the React/Vite app.
- Serve static assets.
- Provide preview deploys for PRs.
- Keep cache invalidation simple.

Good candidates:

- **AWS familiar path:** AWS Amplify Hosting or S3 + CloudFront.
- **Low-cost/fad path:** Cloudflare Pages.
- **Developer-convenience path:** Vercel Hobby.

Recommendation:

Use **Cloudflare Pages or Vercel** for the first public demo because setup and preview deploys are fast. Use **AWS Amplify or CloudFront/S3** if the goal is to stay inside AWS from the start.

### 4.2 API Hosting

Responsibilities:

- Hono API routes.
- Parser orchestration.
- Storage operations.
- Suggestion/eval endpoints.
- Export job creation.
- Health/status routes.

Good candidates:

- **AWS familiar path:** API Gateway + Lambda, or a small container on App Runner/ECS later.
- **Low-cost/fad path:** Cloudflare Workers running Hono.
- **Developer-convenience path:** Vercel Functions.

Recommendation:

Keep Hono because it can run in several places. For AWS, start with **Lambda + API Gateway** if endpoints stay short-lived. If export or model orchestration becomes long-running, split those into workers instead of stretching request handlers.

### 4.3 Database

Responsibilities:

- User records, if accounts exist.
- Saved library entries.
- Published sequence metadata.
- Public/private visibility.
- Edit history and correction logs.
- Eval corpus growth.
- Content version references.

Good candidates:

- **AWS familiar path:** DynamoDB for document-style storage, or RDS/Aurora/Postgres when relational queries matter.
- **Low-cost Postgres path:** Neon free tier.
- **Integrated app backend path:** Supabase.
- **Cloudflare path:** D1 if staying all-in on Workers and accepting SQLite semantics.

Recommendation:

Use **Postgres-shaped thinking** for the long-term data model even if the first hosted demo stores JSON documents. `LibraryEntry`, `PublishedSequence`, `User`, `ContentVersion`, `ExportJob`, and `CorrectionEvent` are naturally queryable records. If minimizing cost matters more than staying pure AWS, **Neon Postgres** is a strong first hosted DB. If staying AWS matters more, use **DynamoDB for the first share/publish layer** and defer Postgres until cloud libraries need richer queries.

### 4.4 Object Storage and CDN

Responsibilities:

- Rendered exports: mp4, webm, gif.
- Generated thumbnails.
- Public share bundles.
- Audio sample packs.
- ONNX/style model artifacts.
- Book-derived internal artifacts, if ever hosted privately.

Good candidates:

- **AWS familiar path:** S3 + CloudFront.
- **Low-cost/fad path:** Cloudflare R2 + Cloudflare CDN.
- **Integrated path:** Supabase Storage for small projects.

Recommendation:

For anything public and media-heavy, object storage is non-negotiable. Prefer **R2** if egress cost is the main concern. Prefer **S3** if staying in AWS and using IAM/event integrations matters more.

### 4.5 Queue and Workers

Responsibilities:

- Export jobs.
- ffmpeg muxing.
- Batch validation.
- Parser eval runs.
- Content migration jobs.
- Future pose-estimation/video ingestion.

Good candidates:

- **AWS familiar path:** SQS + Lambda for small jobs; SQS + ECS/Fargate/Batch for heavier ffmpeg/video jobs.
- **Cloudflare path:** Queues + Workers for lightweight jobs, but not ideal for heavy ffmpeg.
- **Hybrid path:** API on serverless, heavy jobs on a cheap container host.

Recommendation:

Do not run heavy exports inside normal API requests. Use an `ExportJob` record plus queue. Browser `MediaRecorder` remains the cheap quick path; hosted reproducible export becomes an async worker path.

### 4.6 Auth

Responsibilities:

- Optional accounts.
- Private libraries.
- Publish permissions.
- Import/export ownership.
- Abuse controls around parser/export usage.

Good candidates:

- **AWS familiar path:** Cognito.
- **Low-friction path:** Clerk, Supabase Auth, Auth.js, or Better Auth depending on frontend/API shape.
- **Cloudflare path:** Access is good for admin/internal gates; not a full product auth layer by itself.

Recommendation:

Defer auth until Mode C unless public publishing needs attribution or abuse controls earlier. Keep the domain model account-agnostic until then. Add `owner_id` and visibility at the storage boundary, not inside motion/rhythm/ontology schemas.

### 4.7 Parser Provider

Responsibilities:

- Natural-language prompt to structured sequence.
- Structured output validation.
- Timeout/retry/error surfacing.
- Cost control.

Good candidates:

- **Local/dev:** Ollama.
- **Hosted:** OpenAI, Anthropic, Gemini, or self-hosted model endpoint.

Recommendation:

Keep `LLMProvider` as the abstraction. Hosted mode should start with a paid API provider only after adding quotas/rate limits. Never let a public unauthenticated endpoint call an uncapped model provider.

### 4.8 Observability and Cost Controls

Responsibilities:

- API logs and traces.
- Frontend error reporting.
- Export job status.
- Parser latency and failure rate.
- Cost dashboards.
- Usage limits by route/user/IP.

Minimum requirements:

- Structured API logs.
- Request IDs.
- Health route.
- Error reporting for frontend.
- Budget alerts.
- Rate limiting on parser and export endpoints.
- Provider usage metadata stored with parser/export jobs.

AWS-native tools:

- CloudWatch Logs/Metrics.
- AWS Budgets.
- X-Ray or OpenTelemetry later.

Portable tools:

- Sentry for frontend/API errors.
- OpenTelemetry-compatible traces later.

---

## 5. Candidate Deployment Shapes

## Option 1: AWS-Native, Familiar, Serious

Best when: the builder wants AWS practice and a conventional platform story.

```text
React/Vite
  -> AWS Amplify Hosting or CloudFront/S3

Hono API
  -> API Gateway + Lambda

Database
  -> DynamoDB first, or RDS/Aurora/Postgres later

Object storage
  -> S3 + CloudFront

Async jobs
  -> SQS + Lambda for small jobs
  -> ECS/Fargate/Batch for ffmpeg/video later

Auth
  -> Cognito when cloud library ships

Observability
  -> CloudWatch + AWS Budgets
```

Pros:

- Familiar AWS building blocks.
- Good portfolio signal for platform engineering.
- Strong IAM and event integration.
- Clean path to heavier workers.

Cons:

- Free tier is more complicated and time-limited.
- Easy to accidentally create small charges.
- RDS/Postgres is not the cheapest default.
- More setup than Cloudflare/Vercel for a first demo.

Use this if the goal is “learn and show real AWS.”

## Option 2: Free/Fad-Friendly Edge Stack

Best when: the builder wants the app online cheaply and quickly.

```text
React/Vite
  -> Cloudflare Pages

Hono API
  -> Cloudflare Workers

Database
  -> D1 for small relational state
  -> or Neon Postgres if Postgres matters

Object storage
  -> Cloudflare R2

Async jobs
  -> Cloudflare Queues for lightweight jobs
  -> external/container worker for ffmpeg-heavy jobs

Auth
  -> Better Auth/Auth.js/Clerk/Supabase Auth later

Observability
  -> Cloudflare analytics + Sentry
```

Pros:

- Very cheap for static + light API.
- Hono fits Workers well.
- R2 is attractive for media because egress is not the usual S3-style pain.
- Good fit for public embeds and share pages.

Cons:

- Heavy export/video jobs are awkward.
- D1 is SQLite, not Postgres.
- Some limits are edge-runtime-shaped, not Node-server-shaped.
- AWS familiarity carries over less directly.

Use this if the goal is “get it live with minimal spend.”

## Option 3: Hybrid Practical

Best when: the builder wants AWS for backend learning but cheap web/media primitives.

```text
React/Vite
  -> Cloudflare Pages or Vercel

Hono API
  -> AWS Lambda + API Gateway

Database
  -> Neon Postgres

Object storage
  -> Cloudflare R2

Async jobs
  -> AWS SQS + Lambda/ECS worker

Auth
  -> Clerk/Auth.js/Supabase Auth, or Cognito if keeping identity in AWS
```

Pros:

- Uses AWS where it is educational.
- Uses cheap managed services where AWS would be annoying or costly.
- Keeps the app portable.
- Avoids overcommitting to one vendor too early.

Cons:

- More vendors.
- More secrets/config.
- Cross-provider IAM and observability are less tidy.

Use this if the goal is “ship cheaply but keep a serious backend path.”

---

## 6. Recommended First Hosted Slice

Build the hosted version in this order:

1. **Static public demo**
   - Deploy frontend.
   - Bundle read-only content.
   - No auth.
   - No cloud writes.

2. **Hosted API health + parser**
   - Add `/health`.
   - Add hosted `/parse` behind strict rate limits.
   - Keep local Ollama available in dev.

3. **Published sequence snapshots**
   - Add `PublishedSequence`.
   - Store immutable JSON snapshot.
   - Public URL renders read-only playback.
   - No accounts required if publishing is admin-only at first.

4. **Export artifact storage**
   - Store rendered clips/thumbnails in object storage.
   - Public share page links to artifacts.

5. **Optional accounts + cloud library**
   - Add auth.
   - Add private `LibraryEntry` storage.
   - Add local JSON import/export.

6. **Async export worker**
   - Add queue.
   - Add worker status.
   - Add ffmpeg path outside request/response.

---

## 7. Data Model Additions For Hosting

Keep these outside the core motion/rhythm schemas where possible.

```text
User
  id
  email/auth_provider_subject
  created_at

CloudLibraryEntry
  id
  owner_id
  library_entry_json
  schema_version
  created_at
  updated_at

PublishedSequence
  id
  slug
  owner_id nullable
  source_library_entry_id nullable
  sequence_snapshot_json
  content_version
  visibility
  created_at
  unpublished_at nullable

ExportJob
  id
  owner_id nullable
  published_sequence_id nullable
  status
  request_json
  artifact_url nullable
  error_json nullable
  created_at
  completed_at nullable

CorrectionEvent
  id
  owner_id nullable
  original_prompt
  before_sequence_json
  after_sequence_json
  source
  created_at
```

Principle: store the canonical domain payload as schema-validated JSON, then index the fields needed for product queries.

---

## 8. Security and Abuse Guardrails

Minimum guardrails before any public write/API surface:

- Rate limit `/parse`, `/export`, and publish endpoints.
- Require auth or admin token for expensive hosted operations.
- Add request size limits for prompts and JSON payloads.
- Add content validation before storing public snapshots.
- Use signed upload/download URLs for private artifacts.
- Keep private libraries separate from published immutable snapshots.
- Never expose raw provider keys to the browser.
- Never host copyrighted book excerpts or Carybé-derived assets publicly without rights review.
- Add budgets/alerts before turning on paid cloud providers.

---

## 9. Cost Notes As Of 2026-04-20

Free tiers change. Treat this as directionally useful, not contractual truth.

- AWS now uses a newer Free Tier/credit framing for new customers, and several services still advertise service-level free allowances. AWS is powerful but easiest to misconfigure into small charges.
- API Gateway and Lambda are viable for low-traffic APIs; official pages advertise monthly free request allowances, but eligibility and duration matter.
- AWS Amplify Hosting can be a clean AWS-native frontend path and has a published hosting free tier/credit story.
- Vercel Hobby remains very convenient for personal projects, with fixed free caps rather than pay-as-you-go overages on Hobby.
- Cloudflare Pages/Workers/R2/D1 are currently very attractive for cheap public demos, especially static hosting and object storage.
- Neon has a no-credit-card free Postgres plan that is attractive for early hosted DB needs.
- Supabase remains attractive when auth + Postgres + storage in one product matters, but its free quotas are tighter than “infinite backend.”

---

## 10. Open Decisions

These should become ADRs when hosting work starts:

1. First public deploy target: AWS Amplify, Cloudflare Pages, or Vercel?
2. API runtime: AWS Lambda/API Gateway, Cloudflare Workers, or Vercel Functions?
3. DB: DynamoDB, Postgres, D1, or Supabase?
4. Object storage: S3 or R2?
5. Auth: none, Cognito, Clerk/Auth.js, Supabase Auth, or Better Auth?
6. Hosted parser provider: keep local-only, use OpenAI/Anthropic/Gemini, or self-host?
7. Export strategy: browser-only initially, or add worker as soon as public sharing exists?
8. Public sharing policy: anonymous/admin-only publish first, or accounts first?

---

## 11. Current Recommendation

For the first post-MVP hosted slice:

```text
Frontend: Cloudflare Pages or Vercel
API: Hono on AWS Lambda + API Gateway if AWS practice matters; otherwise Hono on Cloudflare Workers
DB: Neon Postgres for fastest cheap hosted relational storage
Objects: Cloudflare R2 for exported media and share bundles
Auth: defer until cloud library mode
Export: browser quick path first; async worker later
```

For the AWS-learning path:

```text
Frontend: AWS Amplify Hosting
API: API Gateway + Lambda
DB: DynamoDB first, Postgres later if queries demand it
Objects: S3 + CloudFront
Queue: SQS
Worker: Lambda for small jobs, ECS/Fargate/Batch for heavier export/video jobs
Auth: Cognito when cloud library mode starts
```

The important architectural move is to keep local-first and hosted modes sharing the same contracts. Hosting should add deployment, persistence, publishing, and provider adapters. It should not fork the domain model.
