# Azure Agent Operations

Azure hosts only the background AI subsystem. The local frontend, backend, PostgreSQL database, and uploads are not hosted in Azure.

## Live Resources

All resources are in `cloud-ai-study-rg`:

| Resource | Purpose | Region |
| --- | --- | --- |
| `cloudaistudyrg` | Private agent image registry | Germany West Central |
| `cloud-ai-agent-env` | Container Apps environment | Sweden Central |
| `cloud-ai-agent-api` | Authenticated HTTPS job API, scale 0-1 | Sweden Central |
| `cloud-ai-agent-worker` | Celery worker, one replica | Sweden Central |
| `cloud-ai-agent-redis` | Temporary queue, progress, and results | Germany West Central |
| `cloud-ai-agent-pull-id` | `AcrPull` managed identity | Sweden Central |
| `cloudaicodex3639` | Private Codex login file share | Sweden Central |
| `workspace-cloudaistudyrgJ8h1` | Active Container Apps logs | Sweden Central |

Do not delete Redis, the managed identity, the storage account/share, or the active Log Analytics workspace while the agent is in use.

## Deploy a New Image

Run from the repository root. Use a new immutable tag for each release and deploy the same tag to both apps so their schemas agree:

```powershell
az acr build --registry cloudaistudyrg --image cloud-ai-agent:v14 --file worker/Dockerfile .
az containerapp update --name cloud-ai-agent-api --resource-group cloud-ai-study-rg --image cloudaistudyrg.azurecr.io/cloud-ai-agent:v14
az containerapp update --name cloud-ai-agent-worker --resource-group cloud-ai-study-rg --image cloudaistudyrg.azurecr.io/cloud-ai-agent:v14
```

Keep the previous working tag as rollback until v14 is verified.

## Optional Frontend Image

The default architecture still serves the frontend locally. To prepare the production frontend image in Azure Container Registry, run from the repository root:

```powershell
az acr build --registry cloudaistudyrg --image cloud-ai-frontend:v1 --file Dockerfile --build-arg VITE_API_BASE_URL=https://your-backend.example/api ./frontend
```

Replace the example URL with the HTTPS URL of the FastAPI backend, including `/api`. The Azure background agent API is a separate service and cannot be used as the frontend backend URL. A publicly hosted frontend needs a backend reachable by the student's browser; the current local backend has not been deployed to Azure.

The frontend build uses only the `frontend/` directory as its context. The Dockerfile compiles static assets and runs unprivileged Nginx on port `8080`. The public API URL is embedded at build time; it cannot be changed by setting a runtime environment variable. Rebuild with a new immutable image tag whenever the frontend or API URL changes.

This command builds and pushes an image; it does not create or update a Container App. If you host this image in Azure Container Apps, configure HTTP ingress with target port `8080`, permit the frontend's HTTPS origin in the FastAPI backend's `FRONTEND_URL` setting, and grant the frontend app's identity permission to pull from the private registry. Keep backend/provider secrets on the server.

Azure CLI build context and build-argument syntax: [Azure Container Registry CLI reference](https://learn.microsoft.com/en-us/cli/azure/acr?view=azure-cli-latest#az-acr-build).

## Required Configuration

The API needs `REDIS_URL`, `AGENT_API_KEY`, and result retention. The worker needs the same Redis URL plus Groq, Codex, retry, and optional SMTP settings. Store keys and passwords as Container Apps secrets, then reference them with `secretref:<name>`.

Important worker values:

```env
FREE_LLM_BASE_URL=https://api.groq.com/openai/v1
FREE_LLM_MODEL=openai/gpt-oss-20b
CODEX_MODEL=gpt-5.6-sol
CODEX_HOME=/codex-auth
LLM_FALLBACK_TO_OFFLINE=false
AGENT_PROVIDER_RETRY_DELAY_SECONDS=300
AGENT_PROVIDER_MAX_RETRIES=288
AGENT_WORKER_CONCURRENCY=1
```

The `/codex-auth` Azure Files mount must remain writable. Check subscription authentication after a new deployment:

```powershell
az containerapp exec --name cloud-ai-agent-worker --resource-group cloud-ai-study-rg --command "codex login status"
```

## Verify Health

```powershell
Invoke-RestMethod "https://cloud-ai-agent-api.politeriver-e5f01e54.swedencentral.azurecontainerapps.io/health"
az containerapp revision list --name cloud-ai-agent-worker --resource-group cloud-ai-study-rg --output table
az containerapp logs show --name cloud-ai-agent-worker --resource-group cloud-ai-study-rg --type console --tail 50
```

## Cost Control

The API already scales to zero. The worker must stay at one replica because it has no Redis event scale rule; setting it to zero prevents queued work from starting. Managed Redis has a base charge while provisioned. For an intentional pause, set the worker to zero and restore it to one before submitting another task.
