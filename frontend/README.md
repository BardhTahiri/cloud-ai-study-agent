# Frontend

Student-facing React and TypeScript workspace, built with Vite.

## Run locally

```sh
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`. Start the backend separately as described in the root README. API requests default to `http://localhost:8000/api`; set `VITE_API_BASE_URL` in the frontend environment to use another backend.

```sh
npm run build
npm run preview
```

The build runs the TypeScript check before generating production assets.

## Production container

The default Docker image builds the app with `npm ci` and `npm run build`, then serves only the generated assets with unprivileged Nginx on port `8080`. The Node toolchain and source files are not included in the final image. Nginx supports client-side navigation, avoids caching the entry page, and caches fingerprinted assets.

Run from the repository root:

```powershell
docker build --build-arg VITE_API_BASE_URL=https://your-backend.example/api -t cloud-ai-frontend:production ./frontend
docker run --rm -p 8080:8080 cloud-ai-frontend:production
```

Open `http://localhost:8080`. Replace `https://your-backend.example/api` with the browser-accessible FastAPI backend URL. For a local-only production preview, omit the build argument to use `http://localhost:8000/api`.

`VITE_API_BASE_URL` is embedded in the JavaScript at build time. Changing a container runtime environment variable does not change the API URL; rebuild the image instead. This URL is public configuration, not a place for API keys or other secrets.

Docker Compose explicitly selects the `development` stage, preserving Vite on port `5173` and its runtime development configuration. Both container commands now use `frontend/` as the build context; `.dockerignore` excludes local dependencies, build output, and frontend environment files.

See `../infra/azure/README.md` for the Azure image build command and hosting prerequisites.

## Study workspace

- Name a package, optionally select a course, and upload a PDF/TXT file or paste study material. Files can also be dragged into the upload area.
- Use **Try sample material** to explicitly load example cloud-computing notes. This still submits to the real backend when generated.
- Open **Fine-tune your package** to edit the learning goal, exact summary/quiz/plan sizes, and Groq Free or Codex provider. Provider credentials and availability are configured on the backend.
- Generate a package to follow its queued, processing, completed, or failed state. All active packages refresh in the library, including packages that are not currently selected.
- Open a completed package to explore topics and PDF figures, read summaries, answer practice questions with feedback and a resettable score, or follow the study plan.
- Use **Export** to download the package, quiz answer key, and study plan as Markdown.
- Search saved packages, select or remove them, and create courses from the sidebar. On smaller screens, **Library** expands the same controls above the workspace.

## Interface conventions

Semantic colors, surfaces, typography, spacing, and motion tokens live in `src/styles/global.css`. The interface uses Epilogue and JetBrains Mono (with system fallbacks), the existing Lucide icon set, and vendored design-taste motion/effect modules. The welcome and authentication styles live in `src/styles/portal.css`.

Source and provider choices use native radio controls. Result tabs support Left/Right arrows, Home, and End. The workspace includes a skip link, visible keyboard focus, live quiz feedback, named task progress, and reduced-motion styles.

## Welcome and accounts

`/` is the public welcome page, `/register` and `/login` connect to real backend authentication, and `/workspace` requires a valid session. The welcome preview includes a local knowledge-check interaction; it does not generate or save a package.

See [authentication setup](../docs/authentication.md) for cookies, origins, production configuration and legacy-data migration. Restart the backend to apply the additive schema update before using accounts.

## Feature structure

The frontend now separates app routing, authentication, marketing, and study features. See [frontend architecture](../docs/frontend-architecture.md) for boundaries, workspace navigation, draft behavior, and verification.
