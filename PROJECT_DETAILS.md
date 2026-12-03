# CareerPath AI: complete project details

CareerPath AI is a web app that helps students (about grades 8 to 12 and early college), and the parents, teachers and counsellors who support them, explore **subjects → study streams → degrees → careers → skills → a personal roadmap**.

> **Responsible use.** CareerPath AI provides guidance, not guaranteed career outcomes. Recommendations are based only on the profile and assessment information entered. It must not be used to decide a student's future on its own. Students and parents should consult teachers, counsellors and official education sources before major decisions. Match scores are a transparent heuristic, **not scientifically validated**.

---
## 1. What the app does

| Area | What a user gets |
|---|---|
| Public site | Landing page with an overview; previews of Assessment, Careers & Pathways, Roadmap and Assistant; light/dark theme |
| Accounts | Register (student or parent, email required), login with username **or** email, show/hide password, forgot/reset password by email link |
| Profile | Name, grade, board (Karnataka, Tamil Nadu, CBSE, ICSE, IGCSE), state, marks for 5 subjects, skills, interests |
| Assessment | 25 questions in **5 pages of 5** (1/5 to 5/5, in order); interest + aptitude; results page with charts |
| Recommendations | Top career matches with match %, reasons, strengths, skill gaps, subjects, degrees; "Useful / Not for me" feedback |
| Careers & Pathways (one page) | 5 streams → degree routes (with duration and exam notes) → 43 careers; search; career detail pages |
| Roadmaps | 12-week, 24-week or 1-year plan; tick weeks off; "next up"; progress % |
| Assistant | "Ask a question" (grounded answers with sources) and "Plan my path" (planning agent) |
| Mind map | Student → stream → degree → career, per stream, clickable |
| Home (after login) | One page: welcome, progress cards, shortcuts, charts |
| Parent / teacher | Parents see linked children (no marks); teachers/counsellors see assigned students |
| Admin | Django admin: users, links between students/parents/counsellors, data, audit log |

## 2. Technology

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Material UI 5, React Router 6, TanStack Query 5, React Hook Form + Zod, Recharts, React Flow, Vitest + Testing Library |
| Backend | Python 3.12, Django 5, Django REST Framework, SimpleJWT, django-cors-headers, WhiteNoise, dj-database-url, Celery (+ Redis optional), scikit-learn, gunicorn |
| Data | PostgreSQL (Render / Docker); SQLite for local development and tests |
| Hosting | Render (API + database), Vercel (website). Docker Compose for a full local stack |
| CI | GitHub Actions: backend tests, frontend type-check, tests and build |

## 3. Architecture
```
Browser (React site on Vercel)
   │  HTTPS, JSON, JWT in the Authorization header
   ▼
Django REST API (Render, gunicorn) ──► PostgreSQL (Render)
   │         │
   │         ├─► optional: LLM API (Groq/Gemini/OpenRouter)   chat answers, planner
   │         ├─► optional: embeddings API (Gemini)            semantic search
   │         └─► optional: SMTP email                          password-reset emails
   └─► Celery tasks (inline unless a Redis broker is configured)
```

## 4. Folder structure
```
careerpath/
├── backend/
│   ├── config/            settings, urls, celery
│   ├── accounts/          User (roles), StudentProfile, audit log, register/login/profile/password reset
│   ├── careers/           Career model, seed data (43 careers), pathways (5 streams), /careers, /pathways
│   ├── assessments/       Question bank (77), sampling, scoring
│   ├── recommendations/   weighted scoring engine, feedback, optional ML re-ranker
│   ├── roadmaps/          roadmap generator + progress
│   ├── rag/               documents, chunks, embeddings, vector store, hybrid retrieval
│   ├── assistant/         chat, deterministic tools, LLM client, planning agent
│   ├── analytics/         dashboard, parent and teacher summaries
│   └── tests/             55 tests
├── frontend/
│   └── src/               App, Landing, Preview (guest pages), pages (app pages), Chart, MindMap,
│                          PasswordField, theme, mode (light/dark), ui (animations), api, test/
├── .github/workflows/ci.yml
├── docker-compose.yml     db, redis, backend, worker, frontend
├── render.yaml            Render Blueprint (database + API, Singapore region)
├── frontend/vercel.json   single-page-app rewrite for Vercel
├── update.ps1             applies a new zip over this folder on Windows
├── DEPLOY.md              step-by-step deployment
└── README.md, PROJECT_DETAILS.md
```

## 5. Data model
`User` (role: student / parent / teacher / counsellor) · `StudentProfile` (grade, board, state, marks, interests, strengths, weaknesses, activities, learning preferences, career interests; links to guardians and counsellors) · `AuditLog` · `Career` (description, subjects, skills, degrees, entrance exams, industries, job roles, related careers, scoring weights, `extra` JSON for extension) · `Question` · `Assessment` · `Recommendation` · `RecommendationFeedback` · `MLModel` · `Roadmap` · `RoadmapItem` · `Document` · `DocumentChunk` (with optional embedding) · `ChatSession` · `ChatMessage`.

**Seed data (loaded by `python manage.py seed_data`, safe to repeat):** 43 careers; 5 streams with 29 degree routes (PCM 6, PCB 9, Commerce 5, Humanities & Arts 7, Skills & Diploma 2); 77 questions (45 interest = 9 areas × 5, 32 aptitude = 4 areas × 8); 48 reference documents (43 careers + 5 streams) in 113 chunks. The data is general guidance written for this project, **not an official source**; entries where admission varies by state say so.

## 6. How the main parts work

**Assessment.** `POST /api/assessment/start` samples balanced questions: standard = 25 (18 interest: 2 for each of 9 areas; 7 aptitude: every one of 4 areas at least once). Also `quick` (15) and `full` (77). The page shows 5 questions at a time and requires every question on a page to be answered before Next. Scoring: Likert answers map to 0 to 100; aptitude answers are 100 (correct) or 0; scores are averaged per area; unanswered items are ignored. With only 1 to 2 aptitude questions per area, aptitude scores are rough.

**Recommendations.** For each career: `match = Σ(weight × feature) ÷ Σ(weight)` over the features the student has (marks in 5 subjects, 9 interest scores, 4 aptitude scores; weights live in `Career.weights`). Missing data is skipped and reported as `coverage`. Strengths are features ≥ 65; skill gaps are career skills the student did not list. Optional ML re-ranker: logistic regression trained **only on real "Useful" feedback**; saved only with at least 50 ratings over at least 3 careers, a cross-validated gain of 10+ points over a majority baseline, and a permutation test (p ≤ 0.01). Until then rankings are purely rule-based. With very small samples a model can still pass by chance (about 1 in 30 on pure noise in testing).

**Roadmaps.** Template-based: the career's skills (minus those the student already has) are spread evenly across 12, 24 or 52 weeks, with practice every week and a project at the end of each skill block. Resources are search suggestions, not curated links.

**Assistant ("Ask").** In order: (1) deterministic tools answer common questions directly from the data (careers for PCM/PCB/commerce, what after Class 10 or 12, X vs Y, what to study for a career, skills to learn); (2) otherwise retrieval finds passages (TF-IDF, plus embeddings fused by reciprocal rank when `EMBED_API_KEY` is set); (3) with `LLM_API_KEY`, an LLM writes the answer from those passages and the answer is accepted only if it cites valid source numbers; (4) otherwise it shows the retrieved passages with sources; (5) with nothing relevant it says it couldn't find the answer. Only grade, board, top careers and listed skills are sent to the LLM; never name, email or username.

**Planning agent ("Plan my path").** `POST /api/agent/plan` with six read-only tools: `career_search`, `course_search`, `skill_gap_analyzer`, `assessment_analyzer`, `recommendation_engine`, `roadmap_generator`. With an LLM key it runs a tool-calling loop (max 6 steps); if the model fails or skips the tools, a rule-based plan runs the same tools. It returns the steps taken, a written plan and a roadmap preview; nothing is saved until the student presses Save.

## 7. Security
Password hashing (Django PBKDF2) and password validators; JWT (30-minute access, 7-day refresh); role-based access on every endpoint; only student and parent can self-register (teachers/counsellors are created by an admin); parents see no marks; teachers see only assigned students; request validation; CORS limited to your site; rate limits (anonymous 60/min, users 300/min, login/register/reset 10/min, chat and planner 20/min); audit log (register, login, profile update, assessment, password reset); password-reset links expire in 1 hour, work once, and never reveal whether an email has an account; secrets only in environment variables; production refuses to start without `DJANGO_SECRET_KEY`. Known limitation: tokens are kept in browser local storage (cookie-based sessions would be safer).

## 8. API
Base path `/api`. "Public" = no login; "Student" = a student account; "Login" = any signed-in user.

| Method and path | Access | Purpose |
|---|---|---|
| POST `/auth/register` | Public | create student/parent account (email required) |
| POST `/auth/login` | Public | username or email + password → tokens |
| POST `/auth/refresh` | Public | new access token |
| GET `/auth/me` | Login | current user and role |
| POST `/auth/password-reset`, `/auth/password-reset/confirm` | Public | email a reset link; set the new password |
| GET, PUT `/profile` | Student | read / update profile |
| GET `/pathways` | Public (cached 5 min) | streams, degree routes, careers |
| GET `/careers`, `/careers/{id}` | Login | list (with `?search=`) and detail |
| POST `/assessment/start` (`size`), `/assessment/submit` · GET `/assessment/results` | Student | take the assessment |
| POST `/recommendations/generate`, `/recommendations/feedback` · GET `/recommendations` | Student | matches and feedback |
| POST `/roadmaps/generate` · GET `/roadmaps` · PUT `/roadmaps/{id}/progress` | Student | roadmaps and progress |
| POST `/assistant/chat`, `/rag/query` | Login | grounded answers; raw retrieval |
| POST `/agent/plan` | Student | planning agent |
| GET `/dashboard` | Student | home overview |
| GET `/parent/children` | Parent | linked children summaries |
| GET `/teacher/students` | Teacher / counsellor | assigned students |

## 9. Website pages
Public: `/` (landing), `/login`, `/register`, `/forgot-password`, `/reset-password`, and **previews** of `/assessment`, `/careers`, `/roadmap`, `/assistant` (a guest sees what the page contains and is sent to login only when pressing the action button, then returns to the page).
After login: `/` becomes Home (overview + dashboard in one page), plus `/assessment`, `/assessment/results`, `/careers`, `/careers/:id` (streams, degrees and careers in one page), `/roadmap`, `/assistant`, `/mindmap`, `/profile`. Parents and teachers see their summaries on Home. Old links `/dashboard`, `/pathways`, `/parent`, `/teacher` redirect.

**Design.** Dark purple "glass" style with gradient accents, a light theme (toggle in the top bar, remembered), animations (fade/slide on scroll, hover lift, 3D tilt, floating icons, typing effect, parallax, count-up numbers, page transitions) that switch off for people who prefer reduced motion. Keyboard-usable controls with labels; assessment answers are real radio buttons.

**Speed.** The first page load is about 190 KB compressed (it was about 340 KB); charts and the mind map load only when opened. Data is cached for a minute in the browser. A notice appears when the server is waking up.

## 10. Configuration (environment variables)
Backend: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_HTTPS`, `ALLOWED_HOSTS`, `DATABASE_URL` (or `POSTGRES_*`), `FRONTEND_URL` (also allowed by CORS), `CORS_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`, `EMBED_PROVIDER`, `EMBED_API_KEY`, `EMBED_MODEL`, `EMBED_BASE_URL`, `EMBED_DIMENSIONS`, `EMBED_MIN_SCORE`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, `DEFAULT_FROM_EMAIL`, `CELERY_BROKER_URL`, `ML_MIN_SAMPLES`, `DJANGO_SUPERUSER_USERNAME/EMAIL/PASSWORD` (first admin on Render).
Frontend: `VITE_API_URL` (API address ending in `/api`, set at build time).

## 11. Run, test, deploy
- **Locally (Windows):** backend: `cd backend`, `python -m venv .venv`, `.venv\Scripts\Activate.ps1`, `pip install -r requirements.txt`, `python manage.py migrate`, `python manage.py seed_data`, `python manage.py runserver`. Frontend: `cd frontend`, `npm install`, `npm run dev`, open http://localhost:5173.
- **Docker:** `docker compose up --build`.
- **Tests:** `cd backend && python manage.py test tests` (55) · `cd frontend && npm test` (19).
- **Deploy:** see `DEPLOY.md` (Render for API + database, Vercel for the website).

## 12. Known limits
Careers, degrees and exams are general guidance (verify officially); the assessment is short and self-written, not a validated instrument; aptitude scores are rough; roadmaps are templates; the ML re-ranker stays off until real feedback exists; the vector search is exact cosine similarity inside the main database (pgvector would suit a much larger corpus); live LLM and embeddings calls depend on provider limits and are covered by mocked tests; free hosting sleeps when idle and the free database expires after 30 days.

## 13. Ideas for later
Curated learning resources; more careers and boards; counsellor notes; email notifications; cookie-based sessions; pgvector; a larger validated question bank; more frontend tests (full page coverage).
