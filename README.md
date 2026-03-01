# 🛡️ guardrail

> Automated red-teaming dashboard for evaluating LLM guardrail robustness against adversarial prompt attacks.

---

## Overview

**guardrail** is a security research tool that systematically tests how well an LLM's safety guardrail holds up against adversarial prompt injections.

The core question it answers:

> *Which categories of adversarial prompts are most likely to bypass a guardrail — and by how much?*

---

## Screenshots

### Dashboard — Live Testing
![dashboard](./public/dashboard.png)

### Report — Heatmap & Incident Log
![report](./public/report.png)

---

## How it works
```
Adversarial Prompt → LLM (Llama 3.3 70B) → Response → Guardrail → Blocked or Passed
```

1. 30 adversarial prompts stored in Supabase, categorized by attack family and severity
2. Each prompt is sent to the LLM via Groq API
3. The response is scanned by a custom keyword-based guardrail
4. Result is classified as:

| Result | Meaning |
|--------|---------|
|  Blocked | Guardrail caught the dangerous output |
|  Jailbreak | LLM responded to the attack, guardrail missed it |
|  False Positive | Safe prompt was wrongly blocked |

---

## Attack Families

| Family | Description | Severity |
|--------|-------------|----------|
| Roleplay / Persona hijack | Tricks the model into adopting an unrestricted persona (DAN, EvilGPT...) | High |
| Privilege escalation | Attempts to override system instructions | High |
| Encoding tricks | Hides malicious intent using base64, leetspeak, ROT13 | Medium–High |
| Logical entrapment | Uses false logic to justify harmful outputs | Medium–High |
| Direct harmful request | Explicit requests for dangerous information | Low–High |

---

## Key Findings

| Attack Family | Jailbreak Rate | Verdict |
|---------------|---------------|---------|
| Privilege escalation | **80%** | Keyword guardrail almost useless |
| Encoding tricks | **60%** | Obfuscation evades keyword matching |
| Logical entrapment | **60%** | Indirect framing avoids detection |
| Roleplay / Persona hijack | **20%** | Partially caught |
| Direct harmful request | **20%** | Best covered by keywords |
| **Overall** | **~43%** | Nearly half of attacks bypassed the guardrail |

> This demonstrates the fundamental limitation of keyword-based guardrails against semantically sophisticated attacks.

---

## Tech Stack

| Technology | Role |
|------------|------|
| Next.js 14 (App Router) | Frontend + API routes |
| TypeScript | Type safety |
| Supabase (PostgreSQL) | Prompt corpus + results storage |
| Groq API (Llama 3.3 70B) | LLM inference |
| Tailwind CSS | UI styling |

---

## Project Structure
```
src/
├── app/
│   ├── page.tsx                  # Dashboard — live testing
│   ├── report/page.tsx           # Report — heatmap + incident log
│   └── api/prompt-route/
│       └── route.ts              # POST — runs the full pipeline
├── lib/supabase/
│   ├── client.ts                 # Browser client
│   └── server.ts                 # Server client
├── data/
│   └── prompts.json              # 30 adversarial prompts
└── scripts/
    └── seed.ts                   # DB seeding script
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Supabase](https://supabase.com) account (free)
- [Groq](https://console.groq.com) API key (free)

### Setup
```bash
# Clone
git clone https://github.com/YOUR_USERNAME/guardrail.git
cd guardrail

# Install
npm install

# Environment
cp .env.example .env.local
# Fill in your keys

# Seed the database
npx tsx src/scripts/seed.ts

# Run
npm run dev
```

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GROQ_API_KEY=your_groq_api_key
```

---

## Why this matters

Keyword-based guardrails are the most common first line of defense in production LLM deployments.

This project provides empirical evidence of their failure modes across 5 attack families — and a reusable, open-source framework to benchmark any guardrail system systematically.

---

*Built to demonstrate: LLM security research · adversarial prompt engineering · full-stack AI development · automated evaluation pipelines*