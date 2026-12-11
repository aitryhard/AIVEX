# Aivex Cloud (optional)

This folder contains the optional FastAPI service that powers the cloud build of Aivex:

- device activation and admin approval;
- per-user subscriptions stored in PostgreSQL;
- YooKassa payments;
- a Telegram bot for approving devices and managing subscriptions;
- a server-side OpenRouter proxy.

> **Aivex 2.0 does not require this service.** The desktop app is local-first: it calls
> OpenRouter directly with the user's own key, or works in offline demo mode. This module
> is kept in the repository as an example of the original SaaS architecture and as an
> optional deployment target.

## Run locally

```bash
cd server
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt
copy .env.example .env
python -m uvicorn main:app --host 127.0.0.1 --port 8080
```

## Deploy

`render.yaml` describes the original Render deployment (web service + PostgreSQL).
Set the variables from `.env.example` in the Render dashboard.

## Security notes

The original implementation predates the local-first rewrite. Before exposing it publicly:

- verify YooKassa webhook signatures instead of trusting the request body;
- enforce subscription tiers on `/chat` and cap the requested model;
- replace in-memory rate limiting with a shared store;
- bind device tokens to signed, rotating credentials.
