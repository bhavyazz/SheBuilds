<div align="center">

<br/>

### न्यायसाथी — Your Justice Companion


<br/>

Every woman deserves to know her rights — not someday, not after hiring a lawyer, but right now, in her own words.

<br/>

</div>

---

## Overview

NyayaSaathi is an AI-powered legal assistant designed to make Indian law understandable, accessible, and actionable for women across India.

Women often face legal issues without knowing their rights, the relevant laws, or where to seek help. NyayaSaathi bridges this gap by offering instant, plain-language legal guidance.

A user simply describes her situation in natural language. NyayaSaathi then:

- Identifies the relevant legal domain
- Explains her rights in simple language
- Provides a personalized step-by-step action plan
- Connects her to verified legal aid organizations
- Offers continued support through follow-up questions

No legal jargon. No consultation fees. No barriers.

---

## Problem Statement

Millions of women in India face legal challenges but remain unaware of their rights.

- 70% of domestic violence survivors never report abuse
- One in three working women faces workplace harassment
- 85% are unaware of free legal aid services
- Legal consultations are often financially inaccessible

Common barriers include:

- Lack of awareness
- Complex legal terminology
- Uncertainty about next steps
- Fear of the legal system
- Limited access to affordable assistance

NyayaSaathi eliminates these barriers through accessible, AI-driven legal support.

---

## Key Features

- Intelligent legal domain detection from plain-language descriptions
- Simple, jargon-free explanations of legal rights
- Personalized action plans tailored to each case
- Verified directory of legal aid organizations and helplines
- Emergency escalation for crisis situations
- Complaint letter and FIR draft generation
- Support for multilingual conversations, including Hinglish
- Privacy-first architecture with zero data storage
- Context-aware follow-up conversations
- Instant access, 24/7

---

## Legal Domains Covered

- Domestic Violence
- Workplace Harassment
- Divorce and Matrimonial Rights
- Property and Inheritance
- Child Custody
- Cyber Harassment
- Medical and Reproductive Rights
- Labor and Employment Rights

---

## How It Works

1. The user describes her legal situation in natural language.
2. System identifies the relevant legal domain and applicable laws.
3. NyayaSaathi explains her rights in clear, simple terms.
4. A personalized step-by-step legal roadmap is generated.
5. Verified legal aid organizations and helplines are recommended.
6. The user can continue asking follow-up questions.

---

## Example

User Input:

> My husband has stopped giving me money and doesn't allow me to speak to my family.

NyayaSaathi Response:

- Identifies the issue as domestic violence
- Explains rights under the Protection of Women from Domestic Violence Act, 2005
- Details rights to maintenance, residence, and protection
- Provides immediate next steps
- Connects the user to helplines and nearby support services

---

## Architecture & Technology Stack

- **Frontend**: Vanilla ES6+ JavaScript SPA + Vite 6 + custom CSS (`src/main.js`, `src/pages/`, `src/components/`, `src/utils/`)
- **Backend**: Stateless Node.js + Express 4 (`server/index.js`, `server/routes/`) with zero database storage
- **AI Inference**: Groq SDK (`llama-3.3-70b-versatile` sequential for reasoning/moderation + `llama-3.1-8b-instant` parallel with stagger for rebuttals, emergency classification fallback, and 429 fallback)
- **Grounded Citations (RAG)**: In-memory BM25 retrieval via `minisearch` over `server/data/corpus.json` + `server/data/ipc-bns-map.json` (IPC/CrPC → BNS/BNSS), with regex post-check (`✓ Verified` / `⚠ Unverified`)
- **Multi-Agent Decision Map**: 6 skeptical agents (`legal`, `financial`, `psychology`, `social`, `rights`, `procedural`) → parallel 8b rebuttal round → 70b Decision Map across 5 paths (`file_fir`, `dv_application`, `legal_notice_or_mediation`, `leave_safely`, `wait_and_document`)
- **Court-Ready Chronology & Action Packet**: Incident extraction + evidence gap flagging + client-side `Tesseract.js` (`hin+eng`) OCR + `jsPDF` export (chronology PDF and 1-click Action Packet combining safety plan, chronology, draft, state DLSA/Sakhi centre, and translation)
- **Safety Layer**: Multilingual/Hinglish emergency keyword detection + parallel 8b classifier, Disguise Mode (Calculator & Notes), Triple-Esc / Shake Quick Exit, offline-capable PWA (`public/sw.js`) for helpline directory, and Web Speech API voice input/TTS (`en`, `hi`, `kn`, `ta`, `te`)

---

## Run Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` in the project root with your Groq API key:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   PORT=3001
   ```
3. Start both backend and frontend in development:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`
4. Run the 30-scenario evaluation suite and view results in-app at `#eval`:
   ```bash
   npm run eval
   ```
5. Build for production:
   ```bash
   npm run build
   ```

---

## Current Limitations

- **Stateless by design**: Case context, chat history, and uploaded evidence live in browser memory (`window.NyayaState`) and are cleared on refresh or Quick Exit.
- **Curated RAG corpus**: Only sections in `server/data/corpus.json` are marked `✓ Verified`; other citations are flagged `⚠ Unverified` for advocate review.
- **Client-side OCR**: `Tesseract.js` (`hin+eng`) processes up to the first 3 pages of scanned PDFs in-browser and may take a few seconds on large images.
- **Voice support**: Web Speech API (`SpeechRecognition`) depends on browser support (best in Chrome/Edge).
- **Legal disclaimer**: Provides legal information, not formal legal advice, and never guarantees outcomes. For free legal aid, call **NALSA 15100**.

---


## Verified Support Network

- National Legal Services Authority (NALSA)
- National Commission for Women (NCW)
- One Stop Centres (Sakhi)
- State Legal Services Authorities
- Women's Helpline 181
- Cyber Crime Portal
- iCALL by TISS

---

## Privacy by Design

- No login required
- No personal data stored
- No conversation history retained
- Completely anonymous usage

This ensures women can seek help safely and confidentially.

---

## Future Roadmap

- Voice-based interactions
- WhatsApp integration
- Offline-first Progressive Web App
- NGO referral dashboard
- Pro bono lawyer network

---

## Impact

NyayaSaathi transforms legal access by placing accurate, immediate, and understandable legal information directly into the hands of women who need it most.

It democratizes justice, reduces dependency on costly consultations, and empowers women to act confidently.

---

## Team

Built at SheBUILDS Hackathon 2026.

- D DIVYASHREE
- P NAGA BHAVYA SREE

---

## Disclaimer

NyayaSaathi provides legal information for educational purposes only. It does not constitute legal advice and does not establish a lawyer-client relationship.

Users should consult qualified legal professionals for formal legal representation.

For emergencies, contact:

- Police: 112
- Women's Helpline: 181

---

<div align="center">

Built for the women who did not know they had rights.

Now they do.


</div>
