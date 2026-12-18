# NyayaSahaya (न्यायसहाय) — Technical & Architectural Manual

**NyayaSahaya** is an advanced, privacy-first, multi-agent AI digital legal intelligence platform designed to empower women in India. It enables users to explore legal rights, analyze cases under Indian law, detect emergencies, translate or summarize legal documents, and generate formal legal complaints anonymously.

---

## 1. System Architecture & Tech Stack

```
               +------------------------------------------------+
               |                  FRONTEND UI                   |
               | - Single Page Application (SPA), Vanilla JS    |
               | - Tailwind-like CSS variables (styles/index.css)|
               | - Canvas Graph Engine / HTML5 Audio & Forms   |
               +-----------------------+------------------------+
                                       |
                                       | HTTP REST / Event-Stream (SSE)
                                       v
               +------------------------------------------------+
               |                 EXPRESS BACKEND                |
               | - CORS (multi-origin configuration)             |
               | - Rate Limiter (max 60 req/min per IP)         |
               | - PDF Reader (pdfjs-dist legacy stream)        |
               +-----------------------+------------------------+
                                       |
                                       | Groq SDK
                                       v
               +------------------------------------------------+
               |                AI COGNITIVE LAYER               |
               | - Llama 3.3 70B (Primary reasoning model)      |
               | - Llama 3.1 8B (Fallback for rate limits)      |
               +------------------------------------------------+
```

### Stack Components:
- **Core Frontend**: HTML5, Vanilla ES Modules, Canvas Rendering API.
- **Frontend Build**: Vite 6.x (running locally on port `5173`/`5174`).
- **Core Backend**: Node.js 18+, Express 4.x (running on port `3001`).
- **Libraries**:
  - `pdfjs-dist`: Text extraction from uploaded PDF files on the server.
  - `multer`: In-memory multipart file upload handling.
  - `express-rate-limit`: Prevent API abuse.
  - `groq-sdk`: Low-latency LLM inference.
  - `concurrently`: Parallel developer environment start.

---

## 2. Global State & Security Framework (`src/main.js`)

The application enforces a **strict privacy framework**:
1.  **Anonymous Gate**: When the user opens the platform, if `window.NyayaState.authenticated` is false, they are blocked by the Auth Gate. They can log in, register, or choose **Continue Anonymously** to skip credentials entirely.
2.  **Shared State (`window.NyayaState`)**:
    -   `authenticated` (boolean): Controls rendering of the sidebar and main viewport.
    -   `user` (string/null): Logged-in email username, or null if anonymous.
    -   `caseContext` (string/null): Caches analyzed case summaries from Case Intelligence so users can pass details to AI Chat or Document Generator without re-typing.
    -   `customEmergency` (array): User-saved personal emergency contacts fetched from `localStorage`.
3.  **The Panic Button (`#panic-btn`)**:
    -   Immediately triggers `localStorage.clear()` and `sessionStorage.clear()`.
    -   Clears active variables in memory.
    -   Performs a hard redirect to `https://www.google.com` to prevent family or employer snooping.

---

## 3. Frontend Pages & Viewport Walkthrough

The application divides functionality into **9 distinct pages** rendered inside the `#page-root` container.

### 3.1. Home Page (`src/pages/home.js`)
The landing viewport designed to introduce the platform and present quick launch pads.
-   **Features**:
    -   **Hero Badge**: Highlights the free, anonymous, and no-login features.
    -   **Topic Pills**: Clickable chips with common legal query topics (e.g. *"My husband is abusive"*, *"Harassed at workplace"*). Clicking any pill sets the text and redirects the user to the Chat tab.
    -   **Feature Cards**: Directly link to Case Intelligence, Deploy Agents, Rights Index, Translator, Drafts, and Myths.
    -   **Bottom Quick Helpline Bar**: Static call links for Police (`112`), Women's Helpline (`181`), NCW (`14490`), and NALSA (`15100`).

### 3.2. AI Legal Chat (`src/pages/chat.js`)
An empathetic legal conversation assistant.
-   **Functional Flow**:
    -   **Context Injection**: If the user has analyzed a case in **Case Intelligence** or **Deploy Agents**, a helper box appears. Clicking *"Continue with analyzed case"* injects the case context as a hidden prompt instruction to personalize the guidance.
    -   **Starter Prompts**: Displays 6 common situation starters for quick query submission.
    -   **SSE Text Streaming**: Receives server responses using standard browser `fetch` reading from the response body stream reader via a `while(true)` loop.
    -   **Markdown Rendering**: Includes custom parsing for markdown elements: bolding (`**`), lists (`-`, `•`), code blocks (`` ` ``), and headers (`#`, `##`, `###`).
    -   **Safety warnings**: If the backend detects physical threats, the page injects an emergency helpline panel directly at the top of the AI's reply.

### 3.3. Case Intelligence (`src/pages/agents.js`)
A multi-dimensional legal document and situational parser.
-   **State Management**:
    -   `caseText`: Stored textual case description.
    -   `activeTab`: Tracks active sub-views: `upload`, `overview`, `risk`, `strength`, `precedents`, `timeline`, `legalhelp`, or `evidence`.
    -   `tabData`: Caches returned JSON outputs per tab to prevent redundant API calls.
-   **Sub-Tab Walkthrough**:
    -   **Upload View**: Supports drag-and-drop file inputs. PDF, TXT, or DOC files are uploaded to `/api/upload/extract-text` and their text is loaded into the situation textarea.
    -   **Overview**: Analyzes case classification, parties involved, key facts, applicable acts, and jurisdiction.
    -   **Risk Analysis**: Renders overall risk level (`low`, `medium`, `high`, `critical`), physical safety factors, and mitigation actions.
    -   **Case Strength**: Displays visual progress bar of case success probability, along with details of evidence available vs. needed.
    -   **Precedents**: Lists landmark rulings. Click-to-expand details reveal citation and relevance.
    -   **Timeline**: Requests procedural timeline calculations based on the selected court tier (e.g. Family Court, High Court).
    -   **Legal Help**: Focuses on finding state-level free legal aid schemes.
    -   **Evidence**: Displays a gallery of uploaded documentation, including base64 image previews.

### 3.4. Deploy Agents (`src/pages/deploy-agents.js`)
An advanced, multi-agent pipeline and knowledge visualizer.
-   **Staged Sub-Views**:
    -   **Input stage**: User details case description.
    -   **Agents stage**: Renders progress cards for all 6 domain agents. As they complete, progress bars update to show the agent's confidence score (mapped to `priority_score`). Clicking a card expands their prediction.
    -   **Graph stage**: Renders an interactive **Knowledge Graph** on an SVG canvas:
        -   Calculates circular layout positions (`cx + r * cos(...)`, `cy + r * sin(...)`) for all 6 agents.
        -   Draws relationship lines between agents: solid green for agreement, solid blue for support, dashed yellow for challenges, and dashed red for conflicts.
        -   Clicking an agent circle dynamically displays their stance, insights, and predictions in a sidebar.
    -   **Debate stage**: Renders transcripts of exchanges between agents. Compiles consensus points, causal chains, and blind spots.
    -   **Final Insights**: Synthesizes conclusions, severity levels, applicable laws, and immediate action items. Includes shortcuts to discuss findings with AI Chat or draft documents directly.

### 3.5. Know Your Rights (`src/pages/rights.js`)
A structured encyclopedia of legal protections for women.
-   **Features**:
    -   **Quick Navigation Chips**: Generates colored buttons corresponding to the 7 key domains for smooth scrolling.
    -   **Expandable Cards**: Renders a card per domain containing:
        -   Applicable Laws and Acts.
        -   Detailed Rights list in simple terms.
        -   Step-by-step guidance plans.
        -   Essential evidence lists to collect.

### 3.6. Legal Aid Directory (`src/pages/legal-aid.js`)
A directory of support channels.
-   **Sub-Sections**:
    -   **Emergency**: Renders national helpline numbers (112, 181, 1930, etc.).
    -   **My Contacts**: Allows users to input name and phone number for custom emergency contacts. These are saved in `localStorage` as JSON and render with click-to-dial links.
    -   **National Bodies**: Information on NALSA, NCW, and Sakhi One Stop Centres.
    -   **NGOs**: Direct links to registered legal advocacy NGOs (Majlis, Swayam, Jagori, SNEHA, Saheli).
    -   **State Commissions**: Links to all state-level Women's Commissions.
    -   **Online Portals**: Access to e-Courts, Digital Police portals, and NCW complaint systems.

### 3.7. Legal Myth Buster (`src/pages/myths.js`)
An interactive educational page.
-   **Features**:
    -   **Search Bar**: Live search filtering of myths.
    -   **Interactive Quiz Mode**: Users guess if a statement is "Fact" or "Myth". If correct, the score updates, and a detailed legal explanation card is displayed.
    -   **Ask AI Checker**: Input field where users can write their own statement. Submitting triggers an API call that returns a detailed verification response from the model.

### 3.8. Complaint Draft Generator (`src/pages/drafts.js`)
Automates document drafting.
-   **Features**:
    -   Select template type (e.g. Police complaint, POSH grievance, legal notice).
    -   Pre-fills the details text area with the cached context (`window.NyayaState.caseContext`) if available.
    -   Renders the output document with a "Copy to Clipboard" button and warnings reminding the user to consult an advocate before submission.

### 3.9. Translator & Summarizer (`src/pages/translate.js`)
A workspace for text manipulation.
-   **Features**:
    -   Source language drop-down (with swap button) and Target language drop-down.
    -   **File Drag-and-Drop Dropzone**: Intercepts PDF/TXT uploads, extracts contents, and populates the source text container.
    -   **Summarize Document Button**: Hits the summarize API to extract structured fields (Plain Summary, Key Points, Legal Terms, Actions Required, Deadlines, Parties Involved, Severity) and displays them in a colored dashboard box.

---

## 4. Backend API Specifications (`server/routes/`)

### 4.1. Chat Router (`server/routes/chat.js`)
-   **`POST /api/chat/stream`**:
    -   *Payload*: `{ messages: [ { role: "user", content: "..." } ] }`
    -   *Processing*: Identifies safety risks using the emergency utility. Streams tokens from `llama-3.3-70b-versatile` using system instructions (`SYSTEM_PROMPT`). If rate-limited (status `429`), falls back to `llama-3.1-8b-instant`.
    -   *Response Format*: Server-Sent Events chunks (`data: {...}`) containing `type: "emergency"`, `type: "token"`, `type: "done"`, or `type: "error"`.
-   **`POST /api/chat/`**: Non-streaming fallback returning `{ content: "..." }`.

### 4.2. Agents Router (`server/routes/agents.js`)
-   **`POST /api/agents/tab`**:
    -   *Payload*: `{ tab: "overview" | "risk" | "strength" | "precedents" | "timeline" | "legalhelp", caseDescription: "...", court: "district" | ... }`
    -   *Processing*: Triggers a prompt designed to return strict, parseable JSON for that tab.
    -   *Response Format*: `{ tab: "...", data: { ... } }` or `{ error: "..." }`.
-   **`POST /api/agents/analyze`**:
    -   *Payload*: `{ caseDescription: "..." }`
    -   *Processing*: Runs the full multi-agent pipeline:
        1.  Deploy Meta Agent to outline agent duties.
        2.  Run all 6 domain agents in sequence, pausing for 800ms between calls to avoid API request rate limits.
        3.  Trigger Agent Debate to find agreements, conflicts, and blind spots.
        4.  Trigger Synthesis to generate final summaries.
    -   *Response Format*: SSE stream events (`stage`, `domains_selected`, `agent_start`, `agent_complete`, `debate`, `synthesis`, `done`, `error`).

### 4.3. Draft Router (`server/routes/draft.js`)
-   **`POST /api/draft`**:
    -   *Payload*: `{ type: "police_complaint" | ... , details: "..." }`
    -   *Processing*: Uses system rules (`DRAFT_SYSTEM`) enforcing numbered paragraph styles, blank brackets for user data, relevant sections, and standard disclaimers.
    -   *Response Format*: `{ draft: "..." }`.

### 4.4. Translate Router (`server/routes/translate.js`)
-   **`POST /api/translate`**:
    -   *Payload*: `{ text: "...", sourceLang: "...", targetLang: "..." }`
    -   *Response Format*: `{ translated: "...", sourceLang: "...", targetLang: "..." }`.
-   **`POST /api/translate/stream`**: Streams translated text.
-   **`POST /api/translate/summarize`**:
    -   *Payload*: `{ text: "..." }`
    -   *Processing*: Returns a plain summary, key points, legal definitions, required actions, deadlines, parties, and severity.

### 4.5. Upload Router (`server/routes/upload.js`)
-   **`POST /api/upload/extract-text`**:
    -   *Payload*: Multipart file form-data under key `file`.
    -   *Processing*: Extracts content from PDFs using `pdfjs-dist` text content streams. Handles plain text, doc files, and marks images as evidence items.
    -   *Response*: `{ text: "...", pages: 12, filename: "..." }` or warnings if the document is scanned.
-   **`POST /api/upload/evidence`**: Accepts up to 10 files and extracts their text or generates base64 data URLs for image files.

---

## 5. Multi-Agent Reasoning Pipeline

The platform uses a collaborative agent design. System prompts for each agent are defined in `server/routes/agents.js`:

```javascript
const AGENT_POOL = {
  legal: {
    name: 'Legal Expert',
    systemPrompt: `You are a Legal Expert Agent specializing in Indian law affecting women.
You analyze cases through: IPC sections, PWDVA 2005, POSH Act 2013, Hindu Succession Act, CrPC, family law, constitutional rights.
You cite specific sections and legal provisions. You identify applicable laws, jurisdiction, and procedural requirements.
You are SKEPTICAL of non-legal resolutions — you believe the law must be invoked for justice.`
  },
  financial: {
    name: 'Financial Advisor',
    systemPrompt: `You are a Financial Expert Agent analyzing women's legal cases through an economic lens.
You focus on: maintenance rights (Section 125 CrPC), property valuation, Stridhan recovery, alimony calculation, financial abuse patterns, economic independence strategies, cost of legal proceedings.
You are SKEPTICAL of solutions that ignore the financial dimension. You believe economic empowerment is key to justice.`
  },
  psychology: {
    name: 'Psychological Counselor',
    systemPrompt: `You are a Psychology Expert Agent analyzing women's legal cases through a mental health and behavioral lens.
You focus on: trauma responses, gaslighting patterns, cycle of abuse, impact on children, coping strategies, emotional safety, when to seek professional help.
You are SKEPTICAL of purely procedural solutions that ignore the psychological toll. You believe healing matters as much as legal victory.`
  },
  social: {
    name: 'Social Worker',
    systemPrompt: `You are a Social Work Expert Agent analyzing women's legal cases through a community and support lens.
You focus on: family dynamics, community resources, shelter homes, support groups, social stigma management, children's welfare, practical survival strategies.
You are SKEPTICAL of solutions that only exist on paper. You believe real-world execution and community support are what matter.`
  },
  rights: {
    name: 'Human Rights Advocate',
    systemPrompt: `You are a Human Rights Expert Agent analyzing women's legal cases through a constitutional and rights-based lens.
You focus on: fundamental rights violations, gender discrimination, constitutional guarantees (Article 14, 15, 21), international conventions (CEDAW), systemic injustice patterns, policy gaps.
You are SKEPTICAL of case-by-case approaches. You believe systemic advocacy and rights awareness are the real solutions.`
  },
  procedural: {
    name: 'Procedural Guide',
    systemPrompt: `You are a Procedural Expert Agent who knows exactly HOW to navigate the Indian legal system.
You focus on: step-by-step filing procedures, which forms to fill, which court to approach, timelines, document checklists, common procedural mistakes, how to deal with police/courts.
You are SKEPTICAL of theoretical advice. You believe knowing the exact process is what empowers women.`
  }
};
```

### 5.1. Agent Debate Orchestrator
The debate step compiles the opinions of the 6 agents into a structured exchange. The prompt instructs the model to construct:
1.  **Relationships**: Direct links between domains (e.g. `from: "legal", to: "procedural", type: "agrees"`).
2.  **Rounds of Deliberation**: 3 rounds where agents debate legal citations, social realities, and psychological considerations.
3.  **Conflicts**: Key friction points, such as legal procedures conflict with physical safety.
4.  **Causal Chains**: Interdependent links, such as financial dependence leads to psychological trauma, which limits procedural action.

---

## 6. Static Data & Knowledge Bases (`server/data/legal-data.js`)

The backend includes a static database in `legal-data.js` containing verified legal information, ensuring fast load times and reliable fallback data.

### 6.1. Legal Aid Directory (`legalAidData`)
-   **Emergency Array**: Structured objects listing number, availability, description, and languages for NALSA, NCW, Cybercrime, Childline, and Police.
-   **National Array**: Detailed profiles of NALSA, NCW, SHe-Box, and Sakhi Centres.
-   **NGOs Array**: Specific state NGOs with phone lines and services.
-   **State Commissions Array**: Complete list of state women's commissions and websites.
-   **Online Portals**: Direct URLs for filing complaints.

### 6.2. Rights Knowledge (`rightsKnowledge`)
Stores legal information for 7 domains:
1.  *Domestic Violence*
2.  *Workplace Harassment*
3.  *Property & Inheritance*
4.  *Dowry*
5.  *Divorce & Maintenance*
6.  *Criminal Protection*
7.  *Cyber Crimes*

Each domain object contains:
-   `laws`: Array of relevant Acts and Sections (e.g. PWDVA 2005, S. 498A IPC).
-   `rights`: List of legal protections.
-   `steps`: Step-by-step guidance plan.
-   `evidence`: List of documents to gather.

### 6.3. Legal Myths (`legalMyths`)
An educational array of common legal misconceptions and facts, divided into categories like Domestic Violence and Work. Used to run the Myth Buster page and verify statements in the AI Myth Checker.

---

## 7. Styling System (`src/styles/index.css`)

The application features a minimalist styling system inspired by modern design principles:
-   **System Typography**: Uses `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto` for a clean look.
-   **Theme Colors**: Defined using CSS variables in `:root`:
    ```css
    --bg-primary: #f9fafb;     /* Warm white */
    --border-color: #e5e7eb;   /* Light gray borders */
    --text-primary: #111827;   /* Charcoal text */
    --text-secondary: #4b5563; /* Dimmed gray text */
    --accent-color: #111827;   /* Deep black/charcoal accent */
    ```
-   **Layout Elements**:
    -   **Mobile Header**: Fixed header with a hamburger menu button (`#hamburger-btn`) for responsive viewports.
    -   **Sidebar**: Collapsible drawer on mobile devices, displaying navigation icons.
    -   **Panic Button**: styled in red (`#dc2626`) for visibility.
    -   **Resource Cards**: Uses hover translations (`transform: translateY(-2px)`) and subtle box-shadows.

---

## 8. Deployment & Development Guide

### 8.1. Local Environment Configuration
1.  Install dependencies:
    ```bash
    npm install
    ```
2.  Create a `.env` file in the root directory:
    ```env
    PORT=3001
    GROQ_API_KEY=your_groq_api_key_here
    ```

### 8.2. Running the Application
-   Start the full development environment (backend + Vite frontend concurrently):
    ```bash
    npm run dev
    ```
-   To run only the backend server:
    ```bash
    npm run server
    ```
-   To run only the Vite client:
    ```bash
    npm run client
    ```

### 8.3. Building for Production
Create the optimized static assets in the `/dist` directory:
```bash
npm run build
```
The Express backend is configured to serve static assets from the `/dist` directory when running in production mode.
