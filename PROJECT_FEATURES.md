# NyayaSahaya — Project Features Documentation

**Project Name:** NyayaSahaya (न्यायसाथी — Your Justice Companion)  
**Version:** 1.0.0  
**Description:** AI-powered digital legal assistant for women in India  
**Created:** 2026

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Core Architecture](#core-architecture)
3. [Main Features](#main-features)
4. [Frontend Pages](#frontend-pages)
5. [Backend Routes & APIs](#backend-routes--apis)
6. [Utilities & Helper Functions](#utilities--helper-functions)
7. [Data Resources](#data-resources)
8. [Technology Stack](#technology-stack)
9. [Security & Safety Features](#security--safety-features)

---

## Project Overview

### Mission
NyayaSahaya is a free, anonymous, AI-powered legal assistant designed to make Indian law understandable, accessible, and actionable for women across India. Users describe their legal situation in natural language and receive instant guidance on their rights, applicable laws, step-by-step action plans, and verified legal resources.

### Problem It Solves
- **Awareness Gap:** 85% of women are unaware of free legal aid services
- **Accessibility:** Legal consultations are financially inaccessible for many
- **Understanding:** Legal jargon and complex procedures overwhelm users
- **Action:** Women don't know what concrete steps to take
- **Fear:** Many don't know where to start or whom to trust

### Key Statistics Targeted
- 70% of domestic violence survivors never report abuse
- 1 in 3 working women faces workplace harassment
- Women often delay seeking help due to fear and uncertainty

---

## Core Architecture

### Tech Stack

**Frontend:**
- **Vite** (v6.0.0) — Ultra-fast build tool and dev server
- **Vanilla JavaScript** — No framework bloat, pure DOM manipulation
- **CSS3** — Custom styling with responsive design
- **Google Fonts** — Inter (English) and Noto Sans Devanagari (Hindi)

**Backend:**
- **Node.js with Express** — RESTful API server
- **Groq API (SDK v0.8.0)** — LLM inference for AI responses
- **Multer** — File upload handling for document uploads
- **CORS** — Cross-origin resource sharing
- **Express Rate Limit** — API protection against abuse

**PDF Processing:**
- **pdfjs-dist** (v5.6.205) — PDF.js for extracting text from uploaded documents

**Development:**
- **Concurrently** — Run server and client simultaneously
- **dotenv** — Environment variable management

### Project Structure

```
SheBuilds/
├── index.html                    # Main HTML entry point with panic exit button
├── package.json                  # Dependencies and scripts
├── vite.config.js               # Vite configuration
├── README.md                     # Project overview
├── .env                          # Environment variables (API keys, etc.)
│
├── src/                          # Frontend source code
│   ├── main.js                   # Main app entry, routing logic
│   ├── styles/
│   │   └── index.css            # Global styles, responsive design
│   └── pages/                    # Individual page components
│       ├── home.js              # Landing page with feature overview
│       ├── chat.js              # AI chat interface with streaming
│       ├── agents.js            # Multi-agent case analysis
│       ├── deploy-agents.js     # 6 expert agents debating case
│       ├── rights.js            # Legal rights knowledge base
│       ├── legal-aid.js         # Legal aid resources & helplines
│       ├── drafts.js            # Document draft generator
│       ├── myths.js             # Legal myths debunking
│       └── translate.js         # Multilingual translator
│
└── server/                       # Backend source code
    ├── index.js                  # Express app setup
    ├── groq.js                   # Groq API client initialization
    ├── data/
    │   └── legal-data.js        # Legal knowledge base (rights, aid, myths)
    ├── prompts/
    │   └── system.js            # System prompt for AI assistance
    ├── routes/                   # API endpoints
    │   ├── chat.js              # Chat streaming endpoint
    │   ├── agents.js            # Case analysis with multi-agent
    │   ├── draft.js             # Legal document drafting
    │   ├── translate.js         # Translation service
    │   ├── upload.js            # Document upload handler
    │   └── data.js              # Static data serving
    └── utils/
        ├── emergency.js          # Emergency phrase detection
        └── groq-helper.js       # Groq API wrapper with fallbacks
```

---

## Main Features

### 1. **AI Chat** — Conversational Legal Guidance

**Purpose:** Users describe their legal situation in natural language and receive immediate, plain-language legal guidance.

**Features:**
- **Real-time Streaming** — Responses stream token-by-token (SSE) for instant feedback
- **Conversation Memory** — Last 12 messages retained for context
- **Emergency Detection** — Automatically detects crisis phrases (beating, death threats, rape, etc.)
- **Rate Limiting Fallback** — Automatically switches to faster model if rate limit hit
- **Multi-language Support** — Understands Hinglish and multiple Indian languages
- **System Prompt** — Specialized prompt designed to provide clear, actionable legal guidance

**Technology:**
- Uses Groq's Llama 3.1 model for fast inference
- Server-Sent Events (SSE) for real-time streaming
- Temperature set to 0.4 for consistent, reliable responses
- Max 4096 tokens per response

**Endpoints:**
- `POST /api/chat/stream` — Streaming chat with emergency detection
- `POST /api/chat` — Non-streaming fallback

---

### 2. **Case Analysis (Agents)** — Multi-Perspective Legal Intelligence

**Purpose:** Users upload their case documents/details for comprehensive analysis from multiple expert perspectives.

**Core Feature: Multi-Agent Case Analysis**
Six specialized AI agents analyze the case independently, each bringing unique expertise:

#### Agent Pool:

1. **Legal Expert Agent** (Color: Indigo)
   - **Role:** Indian law specialist
   - **Expertise:** IPC sections, PWDVA 2005, POSH Act 2013, Hindu Succession Act, CrPC, constitutional rights
   - **Bias:** Believes law must be invoked for justice
   - **Output:** Specific legal provisions, applicable acts, jurisdiction guidance

2. **Financial Advisor Agent** (Color: Green)
   - **Role:** Economic impact specialist
   - **Expertise:** Maintenance rights (Section 125 CrPC), property valuation, Stridhan recovery, alimony, financial abuse
   - **Bias:** Believes economic empowerment is key to justice
   - **Output:** Financial implications, economic independence strategies

3. **Psychology Expert Agent** (Color: Purple)
   - **Role:** Mental health & trauma specialist
   - **Expertise:** Trauma responses, gaslighting, cycle of abuse, impact on children, coping strategies
   - **Bias:** Healing matters as much as legal victory
   - **Output:** Psychological assessment, emotional safety recommendations

4. **Social Worker Agent** (Color: Red)
   - **Role:** Community & support specialist
   - **Expertise:** Family dynamics, shelter homes, support groups, stigma management, children's welfare
   - **Bias:** Real-world execution and community support matter
   - **Output:** Practical survival strategies, community resources

5. **Human Rights Advocate Agent** (Color: Amber)
   - **Role:** Constitutional & systemic justice specialist
   - **Expertise:** Fundamental rights violations, gender discrimination, CEDAW, systemic patterns
   - **Bias:** Systemic advocacy and rights awareness are the real solutions
   - **Output:** Constitutional guarantees, policy gaps, systemic issues

6. **Procedural Guide Agent** (Color: Cyan)
   - **Role:** Legal process navigation specialist
   - **Expertise:** Step-by-step filing procedures, forms, courts, timelines, document checklists
   - **Bias:** Knowing the exact process empowers women
   - **Output:** Procedural roadmaps, what to file where, timelines

**Analysis Tabs:**

When a case is analyzed, it generates detailed intelligence across four tabs:

1. **Overview Tab**
   - Case type classification
   - Key parties involved
   - Core facts extraction
   - Legal domains involved
   - Jurisdiction determination
   - Applicable IPC sections
   - Relevant acts and their applicability
   - Plain-language summary

2. **Risk Assessment Tab**
   - Overall risk score (0-100)
   - Physical safety risk level
   - Legal risk evaluation
   - Financial risk assessment
   - Emotional/psychological risk
   - Escalation likelihood
   - Immediate threats identified
   - Protective measures recommended
   - Risk mitigators

3. **Strength Assessment Tab**
   - Case strength score (0-100)
   - Case strengths listing
   - Weaknesses identification
   - Available evidence types
   - Additional evidence needed
   - Legal merit assessment
   - Success probability estimation
   - Strategic recommendations

4. **Legal Precedents Tab**
   - 6-8 similar Indian legal cases
   - Landmark Supreme Court & High Court decisions
   - Case citations with years
   - Bench information (Justice names)
   - Detailed rulings applicable to user's case
   - Precedent relevance to current situation

**Technology:**
- JSON-structured responses for parsing
- Temperature: 0.2-0.3 for consistent analysis
- Max tokens: 6000+ for detailed analysis
- Parallel agent analysis execution

**Endpoint:**
- `POST /api/agents/analyze` — Upload case for multi-agent analysis

---

### 3. **Deploy Agents** — Expert AI Panel Discussion

**Purpose:** See 6 expert agents debate and discuss the user's case from different angles in real-time.

**Features:**
- **Real-time Debate Interface** — Agents respond one by one with different perspectives
- **Streaming Responses** — Each agent's analysis streams live
- **Color-Coded Agents** — Visual identification of each agent
- **Different Expertise** — Each brings unique angle to problem-solving
- **Conflicting Advice Exploration** — See where experts disagree and why
- **Comprehensive Coverage** — Legal, financial, psychological, social, procedural, rights perspectives

**Use Cases:**
- When user wants to understand all dimensions of their case
- To see how different experts would approach the same problem
- To prepare for multiple possible scenarios
- To understand financial, emotional, legal implications together

---

### 4. **Know Your Rights** — Legal Knowledge Base

**Purpose:** Comprehensive reference guide covering women's rights across 8 legal domains.

**Domains Covered:**

1. **Domestic Violence**
   - Protection of Women from Domestic Violence Act (PWDVA) 2005
   - Restraining orders, interim custody
   - Maintenance rights
   - Safe houses and shelters

2. **Workplace Harassment**
   - Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013 (POSH)
   - Internal Complaints Committee (ICC)
   - Complaint filing procedures
   - Relief and compensation

3. **Divorce & Matrimonial Rights**
   - Indian Divorce Act 1869
   - Hindu Marriage Act 1955
   - Grounds for divorce
   - Alimony and maintenance
   - Child custody provisions

4. **Property & Inheritance**
   - Hindu Succession Act 1956
   - Equal inheritance rights
   - Self-acquired vs. ancestral property
   - Stridhan rights
   - Will and succession planning

5. **Child Custody**
   - Guardian and Wards Act 1890
   - Best interest of child principle
   - Custody vs. guardianship
   - Maintenance for children
   - Visitation rights

6. **Cyber Harassment**
   - Information Technology Act 2000
   - Morphing, revenge porn provisions
   - Online defamation
   - Reporting mechanisms
   - Cybercrime cell coordination

7. **Medical & Reproductive Rights**
   - Medical Termination of Pregnancy Act
   - Consent and bodily autonomy
   - Access to reproductive healthcare
   - Surrogacy regulations
   - Medical negligence claims

8. **Labor & Employment Rights**
   - Equal Remuneration Act 1976
   - Maternity benefits
   - Minimum wages
   - Safe working conditions
   - Grievance redressal mechanisms

**Format:**
- Each domain includes:
  - Simple definition
  - Relevant laws and acts
  - Key rights
  - How to invoke those rights
  - Common scenarios and remedies

---

### 5. **Legal Aid Directory** — Resources & Helplines

**Purpose:** Connect users with verified legal aid organizations, government services, and emergency helplines.

**Sections:**

**Emergency Contacts (24/7):**
- Police Emergency: **112** — Pan-India emergency
- Women's Helpline: **181** — Immediate support and referrals
- National Commission for Women (NCW): **14490** — Violence and discrimination
- NALSA Legal Aid: **15100** — Free legal aid and panel lawyers
- Cybercrime Helpline: **1930** — Online harassment and cybercrime
- Childline: **1098** — Child protection and abuse

**Government Resources:**
- NALSA (National Legal Services Authority) — Free legal aid programs
- One Stop Centres — Safe places for distressed women
- State Women's Commissions — Regional advocacy
- District Legal Aid Authorities — Local support

**NGO & Community Organizations:**
- Domestic violence support shelters
- Workplace harassment complaint bodies
- Legal aid societies
- Women's collectives and support groups

**Each Resource Entry Includes:**
- Name and ID
- Contact number (toll-free if available)
- Description of services
- Available languages
- Operating hours
- Website link (if applicable)
- Type categorization (emergency, legal_aid, counseling, shelter, etc.)

---

### 6. **Draft Generator** — Legal Document Creation

**Purpose:** Generate professionally formatted legal documents based on user's situation.

**Supported Document Types:**

1. **Police Complaint (FIR Application)**
   - Filed with Station House Officer (SHO)
   - Under Indian Penal Code (IPC) sections
   - Used for: domestic violence, assault, harassment, theft, cybercrime
   - Format: Formal petition with complaint details and prayer

2. **Domestic Violence Application**
   - Filed under Protection of Women from Domestic Violence Act (PWDVA) 2005
   - To family court or magistrate court
   - Relief sought: restraining order, residence, custody, maintenance
   - Includes: factual background, grounds, specific reliefs, undertakings

3. **Workplace Harassment Complaint**
   - Filed with Internal Complaints Committee (ICC)
   - Under Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013
   - Contains: nature of harassment, dates, witnesses, relief sought
   - Format: Official complaint letter with legal citations

4. **Legal Notice**
   - Formal written notice to opposing party
   - Used before litigation (prerequisite in many cases)
   - Contains: facts, legal violations, demands, deadline for response
   - Often sent via registered mail with acknowledgment

5. **Maintenance Application**
   - Filed under Section 125 CrPC
   - Petition to court for monthly maintenance/alimony
   - Includes: financial status, dependency claim, calculation basis
   - Can be filed during/after divorce proceedings

6. **Right to Information (RTI) Application**
   - Filed under Right to Information Act 2005
   - Request to government bodies for public information
   - Used to: access documents, verify claims, demand accountability
   - Format: Specific query, receiving officer, urgency statement

**Draft Features:**
- Professional legal formatting with numbered paragraphs
- Blank fields marked as [YOUR NAME], [DATE], [ADDRESS] for user completion
- Relevant legal section citations throughout
- Proper structure: Subject line, body, prayer/relief, signature block
- Disclaimer included: "Review with qualified advocate before submission"
- Temperature: 0.2 (low) for consistency and accuracy

**Endpoint:**
- `POST /api/draft` — Generate document draft

---

### 7. **Translator** — Multilingual Support

**Purpose:** Translate legal documents and guidance into 12 Indian languages while preserving legal terminology.

**Supported Languages:**
1. English (base language)
2. Hindi
3. Telugu
4. Kannada
5. Tamil
6. Bengali
7. Marathi
8. Gujarati
9. Malayalam
10. Punjabi
11. Odia
12. Urdu

**Translation Features:**
- **Legal Terminology Preservation:** Section numbers (e.g., "Section 498A IPC") remain unchanged
- **Formal Tone Maintenance:** Keeps legal document's professional register
- **Transliteration:** Adds parenthetical transliteration for complex legal terms
- **Accessibility:** Translations are understandable by common people, not just lawyers
- **Structure Preservation:** Maintains original document format and layout
- **Streaming Support:** For long documents, SSE streaming for real-time translation

**Use Cases:**
- Translate rights explanations to user's regional language
- Convert draft documents to local language
- Make resources accessible to non-English speakers
- Communicate with family in their preferred language

**Endpoints:**
- `POST /api/translate` — Single request translation
- `POST /api/translate/stream` — SSE streaming for long documents

---

### 8. **Myth Buster** — Debunking Legal Misconceptions

**Purpose:** Address common myths and misconceptions about women's legal rights in India.

**Myths Covered Topics:**
- Dowry and marriage
- Divorce and remarriage
- Inheritance and property
- Domestic violence myths
- Workplace rights myths
- Custody and children
- Common law marriage myths
- Statute of limitations myths

**Each Myth Entry:**
- **The Myth:** What people commonly believe (incorrect)
- **The Reality:** What the law actually says
- **Relevant Laws:** Specific acts and sections
- **Example:** Real-world scenario showing the myth's impact
- **What You Can Do:** Actionable steps based on actual law
- **Danger:** Common harms from believing this myth

**Format:**
- Clear, accessible language
- Emotional hooks to engage readers
- Comparative (myth vs. reality)
- Actionable guidance

---

### 9. **Homepage** — Welcome & Navigation Hub

**Purpose:** Landing page that onboards users and explains the platform's value.

**Key Sections:**

1. **Hero Section**
   - Headline: "Know your rights. Take your power back."
   - Subheading about free, anonymous, no-login-required access
   - Call-to-action buttons: "Start Chatting", "Analyze My Case"

2. **Quick Start Suggestions**
   - Example scenarios users can explore:
     - "My husband is abusive"
     - "Harassed at workplace"
     - "Property rights as daughter"
     - "Want to file for divorce"
     - "Private photos shared online"
     - "Dowry demands from in-laws"

3. **Feature Showcase Cards**
   - **AI Legal Chat:** Plain-language guidance with step-by-step action plans
   - **Case Intelligence:** Upload documents, analyze risk, find precedents
   - **Deploy Agents:** 6 expert AI agents debate your case from every angle
   - **Know Your Rights:** 7 legal domains explained simply
   - **Draft Docs:** Generate professional complaint letters and FIRs
   - **Translator:** 12 Indian languages
   - **Myth Buster:** Legal misconceptions debunked
   - **Legal Aid:** Emergency contacts and resources

4. **Emergency Footer**
   - Prominent emergency helpline numbers
   - Easy-to-tap buttons for phone calls: 112 (Police), 181 (Women's Helpline), 14490 (NCW), 15100 (NALSA)

---

## Frontend Pages

### pages/home.js
- **Function:** `renderHome(root)`
- **Purpose:** Renders landing page
- **Elements:** Hero, feature cards, quick start buttons, emergency contacts
- **Interactions:** Click navigation to other pages

### pages/chat.js
- **Function:** `renderChat(root)`
- **Purpose:** AI chat interface
- **Features:** Message input, streaming responses, emergency detection overlay, context persistence
- **State:** Maintains conversation history in local state

### pages/agents.js
- **Function:** `renderAgents(root)`
- **Purpose:** Case analysis with multi-agent review
- **Features:** Document upload, case input, tab-based analysis (overview, risk, strength, precedents)
- **Technology:** File upload handling, JSON parsing of responses

### pages/deploy-agents.js
- **Function:** `renderDeployAgents(root)`
- **Purpose:** Real-time agent panel discussion
- **Features:** 6 agent cards, streaming responses, color-coded by specialty
- **Interaction:** Agents respond sequentially with their perspective

### pages/rights.js
- **Function:** `renderRights(root)`
- **Purpose:** Legal knowledge base viewer
- **Content:** 8 legal domains with rights explanations
- **Interactions:** Collapsible sections, searchable content

### pages/legal-aid.js
- **Function:** `renderLegalAid(root)`
- **Purpose:** Resources directory
- **Content:** Helplines, government services, NGO contacts
- **Features:** Click-to-call buttons, resource filtering by type

### pages/drafts.js
- **Function:** `renderDrafts(root)`
- **Purpose:** Document generation interface
- **Features:** Type selector (police complaint, DV application, etc.), case details input, real-time preview
- **Output:** Professional draft ready for download/editing

### pages/myths.js
- **Function:** `renderMyths(root)`
- **Purpose:** Myth debunking content
- **Features:** Myth cards with myth vs. reality comparison, actionable advice
- **Interactions:** Expandable cards for detailed explanations

### pages/translate.js
- **Function:** `renderTranslate(root)`
- **Purpose:** Translation interface
- **Features:** Text input, language selector (12 languages), real-time translation
- **Modes:** Single translation or streaming for long documents

---

## Backend Routes & APIs

### Server Setup (server/index.js)
- **Framework:** Express.js
- **Port:** 3000 (default)
- **CORS:** Enabled for frontend communication
- **Rate Limiting:** Express rate limit middleware enabled
- **Body Parser:** JSON parsing enabled
- **Routes:** Mounted under `/api` prefix

### Chat Route (server/routes/chat.js)

#### Endpoint: `POST /api/chat/stream`
**Purpose:** Real-time streaming chat with emergency detection

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "My situation..." },
    { "role": "assistant", "content": "Response..." }
  ]
}
```

**Response (SSE Streaming):**
```
data: {"type": "emergency", "data": {...emergency details...}}
data: {"type": "token", "data": "response text token"}
data: {"type": "done"}
```

**Features:**
- Emergency phrase detection in latest user message
- Context: Last 12 messages retained
- Temperature: 0.4 (balanced)
- Max tokens: 4096
- Fallback to faster model (Llama 3.1 8B) if rate limited

#### Endpoint: `POST /api/chat`
**Purpose:** Non-streaming chat (fallback)

**Response:**
```json
{
  "content": "Chat response text"
}
```

---

### Agents Route (server/routes/agents.js)

#### Endpoint: `POST /api/agents/analyze`
**Purpose:** Multi-agent case analysis

**Request:**
```json
{
  "caseDescription": "Details of the case",
  "courtType": "criminal|family|consumer"
}
```

**Analysis Outputs:**

1. **Overview Analysis Tab**
   - Case type, parties, key facts
   - Legal domains and jurisdiction
   - IPC sections and applicable acts
   - Plain-language summary

2. **Risk Assessment Tab**
   - Risk scores: physical, legal, financial, emotional
   - Escalation likelihood
   - Protective measures
   - Immediate threats

3. **Case Strength Tab**
   - Strength score
   - Strengths and weaknesses
   - Evidence status
   - Success probability
   - Strategic recommendations

4. **Precedents Tab**
   - 6-8 similar Indian court cases
   - Supreme Court and High Court decisions
   - Relevant rulings for user's situation

**Technology:**
- Temperature: 0.2-0.3 (consistent, reliable)
- Max tokens: 6000+
- JSON structured responses

**Agent Pool:** 6 specialized agents (see Features section)

---

### Draft Route (server/routes/draft.js)

#### Endpoint: `POST /api/draft`
**Purpose:** Generate legal documents

**Request:**
```json
{
  "type": "police_complaint|dv_application|posh_complaint|legal_notice|maintenance_application|rti_application",
  "details": "Case details and user information"
}
```

**Response:**
```json
{
  "draft": "Complete legal document text"
}
```

**Document Types:**
1. `police_complaint` — FIR to police
2. `dv_application` — Domestic violence petition
3. `posh_complaint` — Workplace harassment
4. `legal_notice` — Formal notice to opposing party
5. `maintenance_application` — Section 125 CrPC petition
6. `rti_application` — Right to Information request

**Features:**
- Professional formatting with numbered paragraphs
- Blank fields for user completion
- Legal section citations
- Disclaimer included
- Temperature: 0.2 (high consistency)

---

### Translate Route (server/routes/translate.js)

#### Endpoint: `POST /api/translate`
**Purpose:** Single-request translation

**Request:**
```json
{
  "text": "Text to translate",
  "sourceLang": "English",
  "targetLang": "Hindi"
}
```

**Response:**
```json
{
  "translated": "Translated text",
  "sourceLang": "English",
  "targetLang": "Hindi"
}
```

**Supported Languages:** English, Hindi, Telugu, Kannada, Tamil, Bengali, Marathi, Gujarati, Malayalam, Punjabi, Odia, Urdu

**Features:**
- Legal terminology preservation
- Section numbers remain unchanged
- Transliteration for complex terms
- Temperature: 0.2 (accurate)

#### Endpoint: `POST /api/translate/stream`
**Purpose:** SSE streaming for long documents

**Response (SSE Streaming):**
```
data: {"type": "token", "data": "translated text token"}
data: {"type": "done"}
```

---

### Upload Route (server/routes/upload.js)
**Purpose:** Handle document uploads for case analysis

**Features:**
- Multer middleware for file handling
- PDF support with text extraction (pdfjs-dist)
- File validation
- Size limits

---

### Data Route (server/routes/data.js)

#### Endpoint: `GET /api/data/legal-aid`
**Response:** Full legal aid directory JSON

#### Endpoint: `GET /api/data/rights`
**Response:** Legal rights knowledge base JSON

#### Endpoint: `GET /api/data/myths`
**Response:** Myth buster content JSON

---

## Utilities & Helper Functions

### server/utils/emergency.js

#### Function: `detectEmergency(text: string)`
**Purpose:** Detect crisis/emergency phrases in user input

**Danger Phrases Detected:**
- Violence: "hitting me", "beating me", "attacked", "not safe"
- Threats: "threatening to kill", "death threat"
- Confinement: "locked me", "trapped", "can't leave"
- Sexual abuse: "rape", "raped", "sexual assault", "molest"
- Self-harm: "want to die", "kill myself", "suicide"
- Urgency: "right now", "happening now", "currently"
- Child abuse: "hurting my child", "beating my child"
- Failure to report: "police won't help", "police refused"

**Severity Levels:**
- **Critical:** Life-threatening (kill, rape, acid, suicide, imminent danger)
- **High:** Serious harm (other violence, abuse, confinement)

**Output:**
```json
{
  "detected": true,
  "severity": "critical|high",
  "matched_phrases": ["phrase1", "phrase2"],
  "contacts": [
    {"name": "Police Emergency", "number": "112", "icon": "🚔"},
    {"name": "Women's Helpline", "number": "181", "icon": "📞"},
    {"name": "NCW Helpline", "number": "14490", "icon": "🛡️"},
    {"name": "NALSA Legal Aid", "number": "15100", "icon": "⚖️"}
  ]
}
```

**Integration:** Automatically triggered in chat and agents routes; UI displays overlay with emergency contacts.

---

### server/utils/groq-helper.js

#### Function: `groqCall(options: object)`
**Purpose:** Wrapper around Groq API with error handling and fallbacks

**Parameters:**
- `messages` — Array of message objects
- `max_tokens` — Maximum response length
- `temperature` — Randomness control
- `stream` — Enable/disable streaming

**Features:**
- Error handling with retry logic
- Automatic model fallback (70B → 8B if rate limited)
- Rate limit detection (429 status)
- Consistent error responses

**Usage:**
```javascript
const response = await groqCall({
  messages: [{ role: 'system', content: 'System prompt' }, ...],
  max_tokens: 4096,
  temperature: 0.4
});
```

---

### server/prompts/system.js

#### System Prompt
**Purpose:** Core instruction set for AI assistant behavior

**Key Instructions:**
- Respond in simple, jargon-free language
- Always cite relevant Indian laws and sections
- Provide step-by-step action plans
- Identify relevant legal domain (domestic violence, workplace, etc.)
- Suggest verified resources
- Never give medical advice
- Flag emergency situations
- Maintain anonymity and privacy
- Support Hinglish (English-Hindi mix)

---

### server/data/legal-data.js

**Content Exports:**
1. `legalAidData` — All helplines, NGOs, government resources
2. `rightsKnowledge` — 8 legal domains with rights explanations
3. `legalMyths` — Myth vs. reality comparisons

---

## Data Resources

### Legal Aid Directory Structure
```json
{
  "emergency": [
    {
      "id": "string",
      "name": "Organization/Service Name",
      "number": "Phone Number",
      "type": "emergency|legal_aid|counseling|shelter",
      "description": "What they do",
      "available": "24/7|specific hours",
      "languages": ["Language1", "Language2"],
      "website": "URL if applicable",
      "icon": "Character for UI"
    }
  ]
}
```

### Rights Knowledge Structure
```json
{
  "domestic_violence": {
    "name": "Domestic Violence",
    "description": "Overview",
    "laws": ["PWDVA 2005", "IPC Section 498A"],
    "rights": [
      {
        "right": "Protection from abuse",
        "law": "PWDVA 2005",
        "how_to_invoke": "Steps to follow"
      }
    ]
  }
}
```

### Myths Structure
```json
{
  "myth_id": {
    "myth": "What people believe (wrong)",
    "reality": "What the law actually says",
    "law": "Relevant act/section",
    "example": "Real-world scenario",
    "what_you_can_do": "Action steps",
    "danger": "Consequences of believing myth"
  }
}
```

---

## Technology Stack

### Frontend Technologies
| Tool | Version | Purpose |
|------|---------|---------|
| Vite | 6.0.0 | Build tool, dev server, hot module reload |
| JavaScript | ES6+ | Core language, DOM manipulation |
| CSS3 | - | Responsive styling, mobile-first |
| Google Fonts | - | Typography (Inter, Noto Sans Devanagari) |

### Backend Technologies
| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | Latest | JavaScript runtime |
| Express | 4.21.0 | Web framework, routing |
| Groq SDK | 0.8.0 | LLM API access (Llama models) |
| Multer | 2.1.1 | File upload handling |
| CORS | 2.8.5 | Cross-origin resource sharing |
| express-rate-limit | 7.4.0 | API rate limiting |
| dotenv | 16.4.5 | Environment variables |
| pdfjs-dist | 5.6.205 | PDF text extraction |

### Development Tools
| Tool | Version | Purpose |
|------|---------|---------|
| Concurrently | 9.0.0 | Run server + client simultaneously |

### AI/LLM Models
- **Primary:** Groq Llama 3.1 70B (powerful, fast)
- **Fallback:** Groq Llama 3.1 8B Instant (faster, smaller)
- **Provider:** Groq Cloud (extreme speed, low cost)

---

## Security & Safety Features

### 1. **Emergency Detection System**
- Real-time detection of 50+ danger phrases
- Automatic emergency overlay with helpline numbers
- Two severity levels: critical and high
- Integration across chat and agent analysis

### 2. **Privacy & Anonymity**
- No user authentication required
- No data storage on servers
- No cookies or tracking
- No user profiling
- Conversation context stored only in current session

### 3. **Panic Exit Button**
- **Location:** Top-right corner, always visible
- **Function:** Instant page exit
- **Technology:** Clears browser history, closes tab
- **Purpose:** Safety for users in sensitive situations
- **Accessibility:** HTML element `<button id="panic-btn">`

### 4. **Rate Limiting**
- API rate limiting to prevent abuse
- Automatic fallback to faster model
- Prevents service disruption

### 5. **CORS Protection**
- Cross-origin requests restricted
- Prevents unauthorized access
- Whitelist-based frontend access

### 6. **Input Validation**
- All API endpoints validate request parameters
- Type checking on messages, documents
- File size limits on uploads

### 7. **AI Safety Measures**
- System prompts explicitly forbid harmful advice
- Temperature settings kept low (0.2-0.4) for consistency
- Output limited to legal guidance domain
- Fallback mechanisms for API errors

### 8. **Responsive & Accessible Design**
- Mobile-first design for accessibility
- Works offline for most features (client-side rendering)
- Accessible text sizes and contrast ratios
- Keyboard navigation support

---

## How to Use the Platform

### User Journey 1: "I need immediate help"
1. Land on Home page
2. Panic button visible in top-right
3. Emergency helpline numbers in footer
4. Click helpline button to call instantly
5. Alternative: Chat with AI for guidance

### User Journey 2: "Understand my legal rights"
1. Click "Know Your Rights" from sidebar
2. Select legal domain (Domestic Violence, Workplace, etc.)
3. Read simple explanations of laws and rights
4. Get action steps for invoking those rights

### User Journey 3: "I have a legal case"
1. Go to "Case Analysis" (Agents)
2. Upload case documents or describe situation
3. Select court type (criminal, family, etc.)
4. View automated analysis:
   - Overview tab: Legal classification
   - Risk tab: Safety and threat assessment
   - Strength tab: Case evaluation
   - Precedents tab: Similar court decisions
5. Review strategic recommendations

### User Journey 4: "I need multiple perspectives"
1. Go to "Deploy Agents"
2. Enter case description
3. Watch 6 expert agents respond:
   - Legal expert: Law interpretation
   - Financial advisor: Economic implications
   - Psychologist: Mental health impact
   - Social worker: Community support options
   - Human rights advocate: Systemic issues
   - Procedural guide: Step-by-step filing
4. Understand multi-dimensional approach to case

### User Journey 5: "I need a legal document"
1. Go to "Draft Generator"
2. Select document type (Police Complaint, DV Application, etc.)
3. Enter case details
4. Download/copy professional draft
5. Review with lawyer before submission

### User Journey 6: "I speak a different language"
1. Go to "Translator"
2. Paste legal text or copy from platform
3. Select target language (12 options)
4. Get accurate, terminology-preserving translation
5. Understand rights in native language

### User Journey 7: "I need resources"
1. Go to "Legal Aid Directory"
2. Filter by type: Emergency, Counseling, Shelter, etc.
3. Click to call or visit organizations
4. Find verified local support

---

## Key Statistics

- **8 Legal Domains** covered
- **50+ Danger Phrases** detected for emergencies
- **12 Languages** supported for translation
- **6 Expert Agents** analyzing cases from different angles
- **6 Document Types** generatable from templates
- **24/7 Availability** (serverless AI inference)
- **0 Data Storage** (privacy-first)
- **4 Tabs** of analysis per case
- **4096 Token Maximum** per AI response
- **12 Messages** of conversation context retained

---

## Contact & Support

**Platform:** NyayaSahaya (न्यायसाथी)  
**Purpose:** Free legal assistant for women in India  
**Emergency Numbers:**
- Police: 112
- Women's Helpline: 181
- NCW: 14490
- NALSA: 15100

**Note:** This platform provides information and guidance, not legal representation. Always consult with a qualified advocate for formal legal proceedings.

---

*Documentation compiled: May 2026*  
*Project Status: Active Development*  
*Version: 1.0.0*
