# Deploying CareerPath AI: API on Render, website on Vercel (step by step)

- **Render** runs the Django API and the Postgres database (`render.yaml`, Singapore region: closest to India).
- **Vercel** hosts the React website (free, fast worldwide, never sleeps). Django does not fit Vercel, so the API stays on Render.

Do the steps **in order**. Nothing needs a URL until step 5.

---
## Step 0: What you need
A GitHub account (your repo `Priya-vl/CareerPath_AI`), a Render account and a Vercel account (sign in to both with GitHub), Git and Node/Python installed (you already have them).

## Step 1: Clean the repository (do this once, before deploying)
Why: your repo on GitHub currently contains the whole `backend/.venv` folder (9,000+ files) and two zip files. They make cloning slow and must not be there. Also, your local `.env.example` contained a real API key in a commit that was **not pushed**; the steps below remove it before anything is pushed.

1. **Rotate the key (30 seconds, recommended).** The zip you shared contained your `.env`. Go to console.groq.com → API Keys → delete the old key → create a new one. Put the new key only in your local `.env` (never in `.env.example`) and later in Render.
2. **Apply the newest code and the fixed `.gitignore` / `.env.example`** (put your zip's exact file name in the quotes):
   ```powershell
   cd C:\Users\LOKESH\Downloads\careerpath
   .\update.ps1 "C:\Users\LOKESH\Downloads\careerpath-ai (1).zip"
   ```
3. **Start the git history fresh** (6 old commits are lost, which also removes the unpushed key commit):
   ```powershell
   Remove-Item -Recurse -Force .git
   git init -b main
   git add .
   git status
   ```
   Check the `git status` list: it must **not** show `.venv`, `node_modules`, `.env` or any `.zip`, and should be about 130 files. Then confirm nothing bad is staged:
   ```powershell
   git ls-files | Select-String -Pattern "\.venv|\.env$|\.zip$|db.sqlite3"
   ```
   It should print nothing. If it prints something, stop and tell me.
4. **Commit and push** (this replaces the history on GitHub):
   ```powershell
   git commit -m "CareerPath AI"
   git remote add origin https://github.com/Priya-vl/CareerPath_AI.git
   git push -u --force origin main
   ```
5. Open the repo on GitHub and check you see `backend`, `frontend`, `render.yaml`, `DEPLOY.md` and **no** `.venv` folder.

## Step 2: Create the API and database on Render
**If you already deployed before** (the old deployment is in Oregon, which is slow for India): in the Render dashboard delete the old `careerpath-api` web service and the old `careerpath-db` database first (the free plan allows one free database). Accounts created during testing are lost; that is expected. Regions cannot be changed on an existing service, so it must be recreated.

1. Render dashboard → **New → Blueprint**.
2. Connect the repo `Priya-vl/CareerPath_AI`, branch `main`. Render reads `render.yaml`.
3. It asks for these values:
   | Name | What to type |
   |---|---|
   | `DJANGO_SUPERUSER_USERNAME` | the admin username you want, e.g. `priya_admin` |
   | `DJANGO_SUPERUSER_EMAIL` | your email |
   | `DJANGO_SUPERUSER_PASSWORD` | a strong password (needed to open `/admin`) |
   | `LLM_API_KEY` | your **new** Groq key, or leave empty |
4. Click **Apply**. Wait until `careerpath-api` shows **Live** (the first build takes several minutes).
5. Open the `careerpath-api` page and copy its address at the top, like `https://careerpath-api-xxxx.onrender.com`. Call it **API_URL**.
6. Test it in the browser: `API_URL/api/pathways`. You should see JSON with 5 streams. If you do, the API works.

## Step 3: Create the website on Vercel
1. vercel.com → **Add New → Project** → import `Priya-vl/CareerPath_AI`.
2. **Root Directory:** click **Edit**, choose `frontend`. Framework should show **Vite**. Leave build settings as detected.
3. **Environment Variables:** add one:
   - Name `VITE_API_URL`
   - Value `API_URL/api` (for example `https://careerpath-api-xxxx.onrender.com/api`). It must start with `https://` and end with `/api`, no trailing slash.
4. Click **Deploy**. Copy the website address Vercel gives you, like `https://careerpath-ai.vercel.app`. Call it **SITE_URL**.

## Step 4: Tell the API where the website is (the only "placeholder" to replace)
Render → `careerpath-api` → **Environment** → find `FRONTEND_URL` (currently `https://placeholder.example.com`) → change it to **SITE_URL** exactly (no trailing `/`) → **Save changes**. The API restarts (about a minute). This allows the website to call the API and makes password-reset links point to your site.

## Step 5: Check everything
1. Open SITE_URL. The landing page appears (the first call may take up to a minute while the free API wakes).
2. **Create account** (with a real email) → you land on Profile. Fill marks and save.
3. **Assessment** → Start: 5 pages of 5 questions → finish → results with charts and matches.
4. **Careers & Pathways**, **Roadmap** (create one, tick a week), **Assistant** (try "What should I do after class 10?").
5. Sign out; open `/assessment` while signed out: you should see the preview, and only be sent to login when pressing Start.
6. `API_URL/admin` → sign in with your superuser.

## Step 6: Make it faster
What makes a free deployment feel slow, and what to do:
| Cause | What you can do |
|---|---|
| The free API **sleeps after about 15 minutes idle**; the first visit then waits up to a minute | Keep it awake with a free monitor: uptimerobot.com → Add monitor → HTTP(s) → URL `API_URL/api/pathways` → every 5 minutes. (Always-on uses a lot of Render's monthly free instance hours; check the current limit.) Or upgrade the API to a paid instance. The site shows "Waking up the server…" while it waits. |
| Distance: a server in the US adds about 0.25 s to every request from India | `render.yaml` now uses **Singapore**; Step 2 recreates the services there. |
| Big first download | Fixed in code: first load is about 190 KB compressed (was about 340 KB); charts and the mind map load only when opened. |
| Heavy visual effects on phones | Fixed in code: no constantly animating background; blur is off on small screens. |
| Free API is small (512 MB, shared CPU) | Paid instance if you have many students at once. |

## Optional features (Render → `careerpath-api` → Environment → add, then Save)
| Variable | Effect |
|---|---|
| `LLM_API_KEY` (+ `LLM_PROVIDER`, `LLM_MODEL`) | AI-written assistant answers and the LLM planner |
| `EMBED_API_KEY` | semantic (embeddings) search; default provider Gemini |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` | real password-reset emails. **Without these, reset emails are only printed in the Render logs.** |
| `CELERY_BROKER_URL` | background workers with Redis (not needed at this size) |

## Troubleshooting
| Problem | Fix |
|---|---|
| Website shows network error / CORS error | `FRONTEND_URL` in Render must equal SITE_URL exactly (https, no trailing `/`). `VITE_API_URL` in Vercel must end with `/api`; after changing it, **Redeploy** in Vercel (it is fixed at build time). |
| Vercel page is blank or 404 on refresh | Root Directory must be `frontend` (it contains `vercel.json`). |
| Render build fails on the Python version | Render → Environment → `PYTHON_VERSION`: use a version Render lists (for example `3.12.8` or another 3.12.x). |
| `DisallowedHost` / 400 from the API | `ALLOWED_HOSTS` must include `.onrender.com` (it does by default). |
| API keeps restarting | Free plan memory (512 MB). Check Render logs; upgrade the instance. |
| Can't log in to `/admin` | Use the superuser values from step 2; they are created on the first start. |
| Password-reset email never arrives | Configure the `EMAIL_*` variables above. |
| First request very slow | The free API was asleep (see Step 6). |

## Updating later
Change code locally → `git add .` → `git commit -m "message"` → `git push`. Render and Vercel redeploy automatically. To apply a zip I send you: `.\update.ps1 "<zip path>"` then the same git commands.

## Never commit secrets
Keep real keys only in `.env` (ignored by git) and in the Render/Vercel dashboards. `.env.example` must contain empty values.

## Free-tier facts to verify on the provider pages (they change)
Render free web services sleep when idle; a free Postgres database expires about 30 days after creation (then a grace period, then deletion), so **upgrade the database before real students use it**.

hi