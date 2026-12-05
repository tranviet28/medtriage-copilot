# MedTriage Copilot — Responsible AI Clinical Intake & Safety Guardrails

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)

Built for **SLAY HACKS 2026 (`$4,500 USD` Cash Pool)** (`https://slayy-hacks.devpost.com/`).

- **Live Web App (GitHub Pages):** `https://tranviet28.github.io/medtriage-copilot/`
- **Demo Video (720p H.264):** `demo/medtriage-demo.mp4`

## Features
- **Deterministic Red-Flag ESI Triage (`ESI-1..ESI-5`):** Detects ACS, neurological/meningeal red flags, hypoxemia, and high-grade fever.
- **Drug-Interaction & Allergy Guardrail Matrix:** Catches high-risk pairs (`Warfarin + Aspirin`, `Sertraline + Tramadol`) before clinician review.
- **Responsible AI:** Blocks autonomous prescribing, quantifies confidence, and generates a structured SOAP note requiring clinician sign-off.

## Quick Start
```bash
npm test    # 4/4 automated safety & API tests
npm start   # Start console on http://127.0.0.1:4090
```
