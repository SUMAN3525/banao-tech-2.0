# DevSandbox - Browser-Based Developer Assessment Platform

DevSandbox is a browser-based developer assessment workspace similar to Replit or CodeSandbox. It allows developers to write code, manage files, install NPM packages, and run Vite + React environments entirely in their browser. Changes are synchronized between editors in near real-time via Socket.IO, and saved back to a MongoDB Atlas backend.

---

## How Sandbox Execution Works

DevSandbox runs sandbox containers directly in the browser's client thread using an **iframe-based client bundler (Sandpack)** instead of executing node processes on the server.

1. **Virtual File Tree Mapping**: The client maintains the project files as a state dictionary (`{ "/src/App.jsx": { code: "..." } }`).
2. **In-Browser Bundler**: The Sandpack provider instantiates an iframe that acts as a hot-reloading bundler. It handles React/Vite configurations, parses JSX, and executes the code.
3. **NPM Resolution**: When a package (e.g., `lodash`, `canvas-confetti`) is installed, the package is registered inside the virtual `package.json` file. The bundler resolves imports by fetching ES-modules dynamically from unpkg/jsDelivr, compiling them in the browser cache, and running them.

---

## Why Sandpack Over WebContainers?

We evaluated **StackBlitz WebContainers** against **CodeSandbox Sandpack** and opted for Sandpack due to the following trade-offs:

* **Header Requirements**: WebContainers rely heavily on `SharedArrayBuffer`, which mandates strict Cross-Origin-Opener-Policy (COOP) and Cross-Origin-Embedder-Policy (COEP) headers. These headers prevent loading external resources and make hosting/embedding very complex. Sandpack runs in a standard iframe without requiring these headers.
* **Browser Support**: WebContainers fail on multiple mobile browsers and older desktop engines. Sandpack offers broad compatibility across environments.
* **Server Overhead**: Running server-side sandboxes (e.g. Docker containers per user session) results in massive infrastructure bills and container orchestration issues. Client-side sandboxing scales to infinity at virtually zero cost.

---

## Technical Trade-offs & Architecture Decisions

1. **State Persistence Strategy**:
   * **Client**: Changes are stored in React Context state (`ProjectContext`). Edits immediately update the local Sandpack instance for real-time hot-reloading.
   * **Backend**: Project saves to MongoDB are debounced and performed automatically when files are created, renamed, or deleted. Users can also trigger a manual save via the header button.
2. **Collaboration Setup**:
   * Socket.IO provides low-latency events (`join-project`, `code-update`, `cursor-move`). 
   * When user A edits a file, the changes are emitted to user B. Monaco Editor receives the new content and updates the local model while preserving cursor positions.
3. **Monaco Integration**:
   * While Sandpack provides a default editor, we built a custom tabbed interface with `@monaco-editor/react`. This gives users VS Code shortcut maps, advanced auto-completion, and customizable layout sizing.

---

## Known Limitations

* **Pure Node.js Backend Executions**: Since Sandpack compiles frontend files in-browser, you cannot run heavy Node backend services (like Express servers) *inside* the sandbox. It is tuned for React/Vite, HTML5, and JS environments.
* **Offline Sync**: In this version, internet connectivity is required to fetch dependencies from public CDN registries.

---

## Getting Started

### Prerequisites
* Node.js (v18 or higher)
* MongoDB (installed locally or a MongoDB Atlas URI)

### Backend Configuration
1. Open the `/server` directory.
2. Create or verify the `.env` file:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/devsandbox
   JWT_SECRET=supersecret_key_devsandbox_token
   ```
3. Install dependencies and start the backend:
   ```bash
   npm install
   npm run dev
   ```

### Frontend Configuration
1. Open the `/client` directory.
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the Vite hot-reloading development server:
   ```bash
   npm run dev
   ```
4. Access the application in your browser at `http://localhost:5173`.
