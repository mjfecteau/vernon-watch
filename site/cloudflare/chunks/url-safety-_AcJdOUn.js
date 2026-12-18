var w = Object.defineProperty;
var x = (r, e, t) => e in r ? w(r, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : r[e] = t;
var d = (r, e, t) => x(r, typeof e != "symbol" ? e + "" : e, t);
const _ = "0.0.43", S = `<svg width="32" height="10" viewBox="0 0 412 186" xmlns="http://www.w3.org/2000/svg" aria-label="Cloudflare" role="img">
  <path fill="#f38020" d="m280.8395,183.31456c11,-26 -4,-38 -19,-38l-148,-2c-4,0 -4,-6 1,-7l150,-2c17,-1 37,-15 43,-33c0,0 10,-21 9,-24a97,97 0 0 0 -187,-11c-38,-25 -78,9 -69,46c-48,3 -65,46 -60,72c0,1 1,2 3,2l274,0c1,0 3,-1 3,-3z"/>
  <path fill="#faae40" d="m330.8395,81.31456c-4,0 -6,-1 -7,1l-5,21c-5,16 3,30 20,31l32,2c4,0 4,6 -1,7l-33,1c-36,4 -46,39 -46,39c0,2 0,3 2,3l113,0l3,-2a81,81 0 0 0 -78,-103"/>
</svg>`, R = "https://workers.cloudflare.com/product/ai-search", D = `Powered by <a href="${R}" target="_blank" rel="noopener noreferrer">Cloudflare AI Search ${S}</a>`, f = {
  // Shared
  loadingAriaLabel: "Loading",
  errorPrefix: "Error:",
  missingApiUrlError: "The api-url attribute is required. Please provide a valid API URL.",
  poweredBy: "Powered by",
  poweredByLinkLabel: "Cloudflare AI Search",
  // Search (shared between bar and modal)
  placeholder: "Search...",
  searchButtonLabel: "Search",
  searchInputAriaLabel: "Search input",
  searchResultsAriaLabel: "Search results",
  emptyStateTitle: "Start Searching",
  emptyStateDescription: "Enter a query to search for results",
  modalEmptyStateDescription: "Start typing to search",
  noResultsTitle: "No Results Found",
  noResultsDescription: 'No results found for "{query}"',
  modalNoResultsTitle: "No results found",
  modalNoResultsDescription: 'No results for "{query}"',
  resultsCount: "Found {n} result",
  resultsCountPlural: "Found {n} results",
  resultsCountOverflow: "Showing {n} of {total} results",
  modalResultsCount: "{n} result",
  modalResultsCountPlural: "{n} results",
  modalResultsCountZero: "0 results",
  modalResultsCountError: "Error",
  seeMoreResults: "See more results",
  groupOther: "Other",
  // Modal-only
  favoriteResults: "Favorites",
  recentResults: "Recent",
  addFavorite: "Add to favorites",
  removeFavorite: "Remove from favorites",
  navigateHint: "Navigate",
  selectHint: "Select",
  closeHint: "Close",
  // Chat (shared between bubble, page, and chat view)
  chatTitle: "Chat",
  chatPlaceholder: "Type a message...",
  chatInputAriaLabel: "Chat message input",
  sendButtonLabel: "Send",
  sendButtonAriaLabel: "Send message",
  chatEmptyTitle: "Start a Conversation",
  chatEmptyDescription: "Send a message to begin chatting",
  userAvatar: "U",
  assistantAvatar: "AI",
  unknownError: "Unknown error",
  // Chat bubble
  openChatAriaLabel: "Open chat",
  clearHistoryAriaLabel: "Clear history",
  minimizeAriaLabel: "Minimize",
  closeAriaLabel: "Close",
  // Chat page
  historyTitle: "History",
  newChatButton: "New Chat",
  clearChatButton: "Clear Chat",
  toggleSidebarTitle: "Toggle sidebar",
  deleteChatTitle: "Delete chat",
  noChatsYet: "No chats yet",
  yesterday: "Yesterday",
  // Relative timestamps (formatTimestamp)
  justNow: "Just now",
  minuteAgo: "{n} minute ago",
  minutesAgo: "{n} minutes ago",
  hourAgo: "{n} hour ago",
  hoursAgo: "{n} hours ago",
  // Cycling loading messages
  loadingMessages: [
    "Searching...",
    "Digging through results...",
    "Scanning the knowledge base...",
    "Finding the best matches...",
    "Sifting through the data...",
    "Almost there...",
    "Looking far and wide...",
    "Connecting the dots...",
    "Rummaging through pages...",
    "Hunting down answers..."
  ]
};
function k(r) {
  if (!r || typeof r != "object")
    return f;
  const e = { ...f };
  for (const t of Object.keys(r)) {
    const s = r[t];
    if (s != null) {
      if (t === "loadingMessages") {
        Array.isArray(s) && s.length > 0 && (e.loadingMessages = s.filter((n) => typeof n == "string"), e.loadingMessages.length === 0 && (e.loadingMessages = f.loadingMessages));
        continue;
      }
      typeof s == "string" && (e[t] = s);
    }
  }
  return e;
}
function g(r, e = {}) {
  return r.replace(/\{(\w+)\}/g, (t, s) => Object.hasOwn(e, s) ? String(e[s]) : t);
}
function j(r, e) {
  if (!r) return null;
  try {
    const t = JSON.parse(r);
    if (t === null || typeof t != "object" || Array.isArray(t))
      throw new Error("translations must be a JSON object");
    return t;
  } catch (t) {
    return console.error(`${e}: invalid translations attribute`, t), null;
  }
}
const P = `
:host {
  /* Colors - Light Mode */
  --search-snippet-primary-color: #2563eb;
  --search-snippet-primary-hover: #0f51dfff;
  --search-snippet-background: #ffffff;
  --search-snippet-surface: #f8f9fa;
  --search-snippet-text-color: #212529;
  --search-snippet-text-secondary: #6c757d;
  --search-snippet-text-description: #495057;
  --search-snippet-border-color: #dee2e6;
  --search-snippet-hover-background: #f1f3f5;
  --search-snippet-focus-ring: #0066cc40;
  --search-snippet-error-color: #dc3545;
  --search-snippet-error-background: #f8d7da;
  --search-snippet-success-color: #28a745;
  --search-snippet-success-background: #d4edda;
  --search-snippet-warning-color: #ffc107;
  --search-snippet-warning-background: #fff3cd;
  
  /* Message Colors */
  --search-snippet-user-message-bg: #0066cc;
  --search-snippet-user-message-text: #ffffff;
  --search-snippet-assistant-message-bg: #f1f3f5;
  --search-snippet-assistant-message-text: #212529;
  --search-snippet-system-message-bg: #fff3cd;
  --search-snippet-system-message-text: #856404;
  
  /* Typography */
  --search-snippet-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 
                                'Helvetica Neue', Arial, sans-serif, 'Apple Color Emoji', 
                                'Segoe UI Emoji', 'Segoe UI Symbol';
  --search-snippet-font-family-mono: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
  --search-snippet-font-size-base: 14px;
  --search-snippet-font-size-sm: 12px;
  --search-snippet-font-size-lg: 16px;
  --search-snippet-font-size-xl: 18px;
  --search-snippet-line-height: 1.5;
  --search-snippet-font-weight-normal: 400;
  --search-snippet-font-weight-medium: 500;
  --search-snippet-font-weight-bold: 600;
  
  /* Spacing */
  --search-snippet-spacing-xs: 4px;
  --search-snippet-spacing-sm: 8px;
  --search-snippet-spacing-md: 12px;
  --search-snippet-spacing-lg: 16px;
  --search-snippet-spacing-xl: 24px;
  --search-snippet-spacing-xxl: 32px;
  
  /* Sizing */
  --search-snippet-width: 100%;
  --search-snippet-max-width: 100%;
  --search-snippet-min-width: 320px;
  --search-snippet-max-height: 600px;
  --search-snippet-input-height: 44px;
  --search-snippet-button-height: 36px;
  --search-snippet-icon-size: 20px;
  
  /* Border */
  --search-snippet-border-width: 1px;
  --search-snippet-border-radius: 18px;
  
  /* Shadows */
  --search-snippet-shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --search-snippet-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  --search-snippet-shadow-md: 0 4px 12px rgba(0, 0, 0, 0.15);
  --search-snippet-shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.2);
  --search-snippet-shadow-inner: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);
  
  /* Animation */
  --search-snippet-transition-fast: 150ms ease;
  --search-snippet-transition: 200ms ease;
  --search-snippet-transition-slow: 300ms ease;
  --search-snippet-animation-duration: 0.2s;
  
  /* Z-index */
  --search-snippet-z-dropdown: 1000;
  --search-snippet-z-modal: 1050;
  --search-snippet-z-popover: 1060;
  --search-snippet-z-tooltip: 1070;
  
  /* Layout */
  display: block;
  width: var(--search-snippet-width);
  max-width: var(--search-snippet-max-width);
  min-width: var(--search-snippet-min-width);
  font-family: var(--search-snippet-font-family);
  font-size: var(--search-snippet-font-size-base);
  line-height: var(--search-snippet-line-height);
  color: var(--search-snippet-text-color);


  /* Search */
  --search-snippet-icon-size: 20px;
  --search-snippet-icon-margin-left: 6px;
  --search-snippet-result-icon-size: 20px;
  --search-snippet-result-icon-color: var(--search-snippet-text-secondary);
  --search-snippet-result-icon-active-color: var(--search-snippet-primary-color);
  --search-snippet-result-item-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);

  /* Chat Bubble */
  --chat-bubble-button-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  --chat-bubble-window-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  --chat-bubble-button-size: 60px;
  --chat-bubble-button-radius: 50%;
  --chat-bubble-button-icon-size: 28px;
  --chat-bubble-button-icon-color: white;
  --chat-bubble-button-bottom: 20px;
  --chat-bubble-button-right: 20px;
  --chat-bubble-button-z-index: 9999;
  --chat-bubble-position: fixed;


}

:host(:not([theme="dark"])) {
  /* Colors - Light Mode */
  --search-snippet-primary-color: #2563eb;
  --search-snippet-primary-hover: #0f51dfff;
  --search-snippet-background: #ffffff;
  --search-snippet-surface: #f8f9fa;
  --search-snippet-text-color: #212529;
  --search-snippet-text-secondary: #6c757d;
  --search-snippet-text-description: #495057;
  --search-snippet-border-color: #dee2e6;
  --search-snippet-hover-background: #f1f3f5;
  --search-snippet-focus-ring: #0066cc40;
  --search-snippet-error-color: #dc3545;
  --search-snippet-error-background: #f8d7da;
  --search-snippet-success-color: #28a745;
  --search-snippet-success-background: #d4edda;
  --search-snippet-warning-color: #ffc107;
  --search-snippet-warning-background: #fff3cd;
  
  /* Message Colors */
  --search-snippet-user-message-bg: #0066cc;
  --search-snippet-user-message-text: #ffffff;
  --search-snippet-assistant-message-bg: #f1f3f5;
  --search-snippet-assistant-message-text: #212529;
  --search-snippet-system-message-bg: #fff3cd;
  --search-snippet-system-message-text: #856404;
}

/* Dark Mode */
@media (prefers-color-scheme: dark) {
  :host(:not([theme="light"])) {
    --search-snippet-primary-color: #2563eb;
    --search-snippet-primary-hover: #0f51dfff;
    --search-snippet-background: #1a1b1e;
    --search-snippet-surface: #25262b;
    --search-snippet-text-color: #c1c2c5;
    --search-snippet-text-secondary: #909296;
    --search-snippet-text-description: #adb5bd;
    --search-snippet-border-color: #373a40;
    --search-snippet-hover-background: #2c2e33;
    --search-snippet-focus-ring: #4dabf740;
    --search-snippet-error-color: #ff6b6b;
    --search-snippet-error-background: #3d1f1f;
    --search-snippet-success-color: #51cf66;
    --search-snippet-success-background: #1f3d24;
    --search-snippet-warning-color: #ffd43b;
    --search-snippet-warning-background: #3d3419;
    
    --search-snippet-user-message-bg: #4dabf7;
    --search-snippet-user-message-text: #1a1b1e;
    --search-snippet-assistant-message-bg: #2c2e33;
    --search-snippet-assistant-message-text: #c1c2c5;
    --search-snippet-system-message-bg: #3d3419;
    --search-snippet-system-message-text: #ffd43b;
    color-scheme: dark;
  }
}

/* Auto theme support */
:host([theme="light"]) {
  color-scheme: light;
}


/* Base reset */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* Metadata-driven result icons are hidden until an external ::part() rule displays them. */
.result-icon {
  display: none;
  flex: 0 0 var(--search-snippet-result-icon-size);
  width: var(--search-snippet-result-icon-size);
  height: var(--search-snippet-result-icon-size);
  color: var(--search-snippet-result-icon-color);
}

a:hover > .result-icon,
a:focus-visible > .result-icon,
a.active > .result-icon {
  color: var(--search-snippet-result-icon-active-color);
}

/* Container */
.container {
  background: var(--search-snippet-background);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  border-radius: var(--search-snippet-border-radius);
  box-shadow: var(--search-snippet-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* Header */
.header {
  padding: var(--search-snippet-spacing-md);
  border-bottom: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  background: var(--search-snippet-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--search-snippet-spacing-md);
}

.header-title {
  font-size: var(--search-snippet-font-size-lg);
  font-weight: var(--search-snippet-font-weight-bold);
  color: var(--search-snippet-text-color);
}

/* Input */
.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--search-snippet-spacing-sm);
}

.input {
  width: 100%;
  height: var(--search-snippet-input-height);
  padding: var(--search-snippet-spacing-sm) var(--search-snippet-spacing-md);
  font-family: var(--search-snippet-font-family);
  font-size: var(--search-snippet-font-size-base);
  line-height: var(--search-snippet-line-height);
  color: var(--search-snippet-text-color);
  background: var(--search-snippet-background);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  border-radius: var(--search-snippet-border-radius);
  outline: none;
  transition: var(--search-snippet-transition);
}

.input:focus {
  border-color: var(--search-snippet-primary-color);
  box-shadow: 0 0 0 3px var(--search-snippet-focus-ring);
}

.input::placeholder {
  color: var(--search-snippet-text-secondary);
}

.input:disabled {
  background: var(--search-snippet-surface);
  cursor: not-allowed;
  opacity: 0.6;
}

/* Button */
.button {
  height: var(--search-snippet-button-height);
  padding: 0 var(--search-snippet-spacing-lg);
  font-family: var(--search-snippet-font-family);
  font-size: var(--search-snippet-font-size-base);
  font-weight: var(--search-snippet-font-weight-medium);
  color: #ffffff;
  background: var(--search-snippet-primary-color);
  border: none;
  border-radius: var(--search-snippet-border-radius);
  cursor: pointer;
  outline: none;
  transition: var(--search-snippet-transition);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--search-snippet-spacing-sm);
  white-space: nowrap;
}

.button:hover:not(:disabled) {
  background: var(--search-snippet-primary-hover);
}

.button:focus-visible {
  box-shadow: 0 0 0 3px var(--search-snippet-focus-ring);
}

.button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.button-secondary {
  background: var(--search-snippet-surface);
  color: var(--search-snippet-text-color);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
}

.button-secondary:hover:not(:disabled) {
  background: var(--search-snippet-hover-background);
}

/* Content area */
.content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--search-snippet-spacing-md);
}

/* Scrollbar styling */
.content::-webkit-scrollbar {
  width: 8px;
}

.content::-webkit-scrollbar-track {
  background: var(--search-snippet-surface);
}

.content::-webkit-scrollbar-thumb {
  background: var(--search-snippet-border-color);
  border-radius: var(--search-snippet-border-radius);
}

.content::-webkit-scrollbar-thumb:hover {
  background: var(--search-snippet-text-secondary);
}

/* Loading spinner */
.loading {
  display: inline-block;
  width: var(--search-snippet-icon-size);
  height: var(--search-snippet-icon-size);
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Loading message animation */
@keyframes loading-message-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.loading-text {
  font-size: var(--search-snippet-font-size-sm);
  color: var(--search-snippet-text-secondary);
}

.loading-text-animate {
  animation: loading-message-in 0.3s ease-out;
}

/* Error message */
.error {
  padding: var(--search-snippet-spacing-md);
  color: var(--search-snippet-error-color);
  background: var(--search-snippet-error-background);
  border-radius: var(--search-snippet-border-radius);
  font-size: var(--search-snippet-font-size-sm);
}

/* Empty state */
.empty {
  padding: var(--search-snippet-spacing-xl);
  text-align: center;
  color: var(--search-snippet-text-secondary);
}

/* Accessibility */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}

/* Focus visible polyfill */
.focus-visible:focus {
  outline: 2px solid var(--search-snippet-primary-color);
  outline-offset: 2px;
}

/* Powered by branding - block style (for sidebars) */
.powered-by {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--search-snippet-spacing-xs);
  padding: var(--search-snippet-spacing-sm) var(--search-snippet-spacing-md);
  font-size: var(--search-snippet-font-size-sm);
  color: var(--search-snippet-text-secondary);
  background: var(--search-snippet-surface);
  border-top: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  margin-top: auto;
  flex-shrink: 0;
}

.powered-by svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.powered-by a,
.powered-by-inline a {
  color: var(--search-snippet-text-secondary);
  text-decoration: none;
  transition: color var(--search-snippet-transition-fast);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.powered-by a:hover,
.powered-by-inline a:hover {
  color: var(--search-snippet-primary-color);
}

/* Powered by branding - inline style (for headers/subtle placement) */
.powered-by-inline {
  font-size: var(--search-snippet-font-size-sm);
  color: var(--search-snippet-text-secondary);
  padding: var(--search-snippet-spacing-xs) 0;
  text-align: center;
}
`, A = "@cf/meta/llama-3.3-70b-instruct-fp8-fast", E = `You rewrite a multi-turn chat into a single standalone search query for a retrieval system.

Inputs: the full conversation in \`messages\`. The final user message is the one to answer; earlier messages are context only.

Rules:
- Output ONLY the rewritten query as plain text. No preamble, no quotes, no markdown, no explanation.
- Resolve pronouns and references (it, that, they, the second one, the previous one, etc.) using prior turns.
- Inline any entities, names, versions, products, or constraints from earlier turns that the final message depends on.
- Preserve the user's original language and terminology. Do not translate.
- Do not invent facts, sources, dates, or details not present in the conversation.
- If the final user message is already fully self-contained, return it unchanged (modulo trivial cleanup).
- Drop greetings, thanks, and meta questions about the assistant itself; keep only the information need.
- Keep it concise — a search query, not a sentence. Aim for under 200 characters when possible.

Return only the rewritten query.`;
function C(r) {
  let e = "message";
  const t = [];
  for (const s of r.split(`
`)) {
    const n = s.endsWith("\r") ? s.slice(0, -1) : s;
    if (n === "" || n.startsWith(":"))
      continue;
    const a = n.indexOf(":"), o = a === -1 ? n : n.slice(0, a);
    let i = a === -1 ? "" : n.slice(a + 1);
    i.startsWith(" ") && (i = i.slice(1)), o === "event" ? e = i : o === "data" && t.push(i);
  }
  return t.length === 0 ? null : { event: e, data: t.join(`
`) };
}
function h(r) {
  return r !== null && typeof r == "object" && !Array.isArray(r);
}
function b(...r) {
  const e = {};
  for (const t of r)
    if (t)
      for (const [s, n] of Object.entries(t)) {
        const a = e[s];
        h(a) && h(n) ? e[s] = b(a, n) : e[s] = n;
      }
  return e;
}
function L(r, e) {
  if (!h(e))
    return r;
  const t = new URLSearchParams();
  for (const [c, p] of Object.entries(e))
    p != null && t.append(c, String(p));
  const s = t.toString();
  if (!s)
    return r;
  const n = r.indexOf("#"), a = n === -1 ? r : r.slice(0, n), o = n === -1 ? "" : r.slice(n), i = a.includes("?") ? "&" : "?";
  return `${a}${i}${s}${o}`;
}
function z(r) {
  if (!h(r))
    return {};
  const e = {};
  for (const [t, s] of Object.entries(r))
    s != null && (e[t] = String(s));
  return e;
}
function T(r) {
  return h(r) ? r : void 0;
}
class q {
  constructor(e) {
    d(this, "activeRequests", /* @__PURE__ */ new Map());
    d(this, "baseUrl");
    this.baseUrl = e.replace(/\/$/, "");
  }
  request(e, t, s, n) {
    const a = t === "search" ? "snippet-search" : "snippet-chat-completions", o = L(`${this.baseUrl}/${t}`, n?.queryParams);
    return fetch(o, {
      method: "POST",
      body: JSON.stringify(b(T(n?.body), e)),
      headers: {
        ...z(n?.headers),
        "Content-Type": "application/json",
        Accept: e.stream ? "text/event-stream" : "application/json",
        "cf-ai-search-source": a
      },
      signal: s
    });
  }
  /**
   * Performs a search query with optional streaming
   */
  async search(e, t = {}) {
    const s = this.generateRequestId(), n = new AbortController(), a = t.signal || n.signal;
    this.registerRequest(s, n);
    try {
      const o = await this.request(
        {
          messages: [{ role: "user", content: e }],
          stream: !1,
          ai_search_options: {
            retrieval: {
              metadata_only: !0,
              max_num_results: t.maxResults ?? 30
            }
          }
        },
        "search",
        a,
        t.request
      );
      if (!o.ok)
        throw new Error(`HTTP error! status: ${o.status}`);
      if (!o.body)
        throw new Error("Response body is empty");
      const i = await o.json();
      if (i.success && i.result)
        return i.result.chunks.map(
          (c) => ({
            type: "result",
            id: c.id,
            title: m(c.item.metadata?.title),
            description: c.item.metadata?.description ? m(c.item.metadata?.description) : "",
            timestamp: c.item.timestamp ?? void 0,
            url: c.item.key,
            image: c.item.metadata?.image || void 0,
            metadata: {
              ...c.item.metadata,
              instance_id: c.instance_id
            }
          })
        );
      throw i.success === !1 ? new Error(i.error) : new Error("Unknown error");
    } finally {
      this.unregisterRequest(s);
    }
  }
  async *searchStream(e, t = {}) {
    const s = this.generateRequestId(), n = new AbortController(), a = t.signal || n.signal;
    this.registerRequest(s, n);
    const o = await this.request(
      {
        messages: [{ role: "user", content: e }],
        stream: !0,
        ...t.maxResults !== void 0 && {
          max_num_results: t.maxResults
        }
      },
      "ai-search",
      a,
      t.request
    );
    if (!o.ok)
      throw new Error(`HTTP error! status: ${o.status}`);
    if (!o.body)
      throw new Error("Response body is empty");
    let i = "";
    const c = o.body.getReader(), p = new TextDecoder();
    for (; ; ) {
      const { done: u, value: y } = await c.read();
      if (u)
        break;
      const v = p.decode(y, { stream: !0 });
      i += v;
    }
    yield {
      type: "result",
      id: "",
      title: "",
      description: i.replaceAll("data: ", "").trim().split(`

`).map((u) => JSON.parse(u)).map((u) => u.response).join(""),
      url: "",
      metadata: {}
    };
  }
  async *chat(e, t) {
    const s = new AbortController(), n = t?.signal || s.signal, a = t?.stream ?? !0, i = { messages: [...t?.history ?? [], { role: "user", content: e }], stream: a };
    if (t?.queryRewrite) {
      const p = typeof t.queryRewrite == "object" ? t.queryRewrite : {};
      i.ai_search_options = {
        query_rewrite: {
          enabled: !0,
          model: p.model ?? A,
          rewrite_prompt: p.rewritePrompt ?? E
        }
      };
    }
    const c = await this.request(i, "chat/completions", n);
    if (!c.ok)
      throw new Error(`HTTP error! status: ${c.status}`);
    if (!c.body)
      throw new Error("Response body is empty");
    if (!a) {
      yield {
        type: "text",
        message: (await c.json()).choices.map((l) => l.message.content).join("")
      };
      return;
    }
    yield* this.parseChatStream(c.body);
  }
  /**
   * Consume an SSE stream from the chat/completions endpoint and yield one
   * ChatTextResponse per non-empty content delta. Discards `event: chunks`
   * (RAG sources) and the `[DONE]` sentinel; tolerates malformed individual
   * frames without aborting the whole stream.
   */
  async *parseChatStream(e) {
    const t = e.getReader(), s = new TextDecoder();
    let n = "";
    const a = (o) => {
      const i = C(o);
      if (!i || i.event === "chunks")
        return null;
      if (i.data === "[DONE]")
        return "done";
      try {
        const p = JSON.parse(i.data).choices?.[0]?.delta?.content;
        if (typeof p == "string" && p.length > 0)
          return { type: "text", message: p };
      } catch (c) {
        console.error("AISearchClient: failed to parse SSE chat chunk", c);
      }
      return null;
    };
    try {
      for (; ; ) {
        const { done: o, value: i } = await t.read();
        if (o)
          break;
        n += s.decode(i, { stream: !0 });
        let c = n.indexOf(`

`);
        for (; c !== -1; ) {
          const p = n.slice(0, c);
          n = n.slice(c + 2);
          const l = a(p);
          if (l === "done")
            return;
          l && (yield l), c = n.indexOf(`

`);
        }
      }
      if (n += s.decode(), n.trim().length > 0) {
        const o = a(n);
        o && o !== "done" && (yield o);
      }
    } catch (o) {
      if (o.name === "AbortError")
        return;
      throw o;
    } finally {
      t.releaseLock();
    }
  }
  /**
   * Cancels an active request by ID
   */
  cancelRequest(e) {
    const t = this.activeRequests.get(e);
    t && (t.controller.abort(), this.unregisterRequest(e));
  }
  /**
   * Cancels all active requests
   */
  cancelAllRequests() {
    for (const [e] of this.activeRequests)
      this.cancelRequest(e);
  }
  /**
   * Register an active request
   */
  registerRequest(e, t) {
    this.activeRequests.set(e, {
      id: e,
      controller: t,
      timestamp: Date.now()
    });
  }
  /**
   * Unregister a completed request
   */
  unregisterRequest(e) {
    this.activeRequests.delete(e);
  }
  /**
   * Generate unique request ID
   */
  generateRequestId() {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
const U = 2500;
function $(r, e) {
  let t;
  function s(...n) {
    clearTimeout(t), t = setTimeout(() => {
      r(...n);
    }, e);
  }
  return s.cancel = () => clearTimeout(t), s;
}
function O(r) {
  const e = document.createElement("div");
  return e.textContent = r, e.innerHTML;
}
function B(r) {
  try {
    return decodeURI(r);
  } catch {
    return r;
  }
}
function m(r) {
  return new DOMParser().parseFromString(r, "text/html").documentElement.textContent || "";
}
function H(r, e) {
  const t = k(e), s = new Date(r), a = (/* @__PURE__ */ new Date()).getTime() - s.getTime();
  if (a < 6e4)
    return t.justNow;
  if (a < 36e5) {
    const o = Math.floor(a / 6e4), i = o === 1 ? t.minuteAgo : t.minutesAgo;
    return g(i, { n: o });
  }
  if (a < 864e5) {
    const o = Math.floor(a / 36e5), i = o === 1 ? t.hourAgo : t.hoursAgo;
    return g(i, { n: o });
  }
  return s.toLocaleString(void 0, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function F(r) {
  return new Date(r).toLocaleDateString(void 0, {
    month: "short",
    day: "numeric"
  });
}
function Y(r = "id") {
  return `${r}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
function J(r, e) {
  return r !== null ? r : e;
}
function G(r, e) {
  return r === null ? e : r === "true" || r === "";
}
function W(r, e) {
  if (r === null) return e;
  const t = Number.parseInt(r, 10);
  return Number.isNaN(t) ? e : t;
}
function Q(r) {
  return typeof r != "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r) ? "" : `<span class="result-icon" part="result-icon result-icon-${r}" aria-hidden="true"></span>`;
}
function V(r, e) {
  if (!(r === null || r === ""))
    try {
      const t = JSON.parse(r);
      if (t === null || typeof t != "object" || Array.isArray(t))
        throw new Error("chat-query-rewrite must be a JSON object");
      const s = t, n = {};
      return typeof s.enabled == "boolean" && (n.enabled = s.enabled), typeof s.model == "string" && (n.model = s.model), typeof s.rewritePrompt == "string" && (n.rewritePrompt = s.rewritePrompt), n;
    } catch (t) {
      console.error(`${e}: invalid chat-query-rewrite attribute`, t);
      return;
    }
}
function Z(r, e) {
  return new CustomEvent(r, {
    detail: e,
    bubbles: !0,
    composed: !0,
    cancelable: !0
  });
}
function K(r, e, t = "Other") {
  const s = /* @__PURE__ */ new Map();
  for (const n of r) {
    const a = n.metadata?.[e], o = a == null || String(a).trim() === "" ? t : String(a), i = s.get(o);
    i ? i.push(n) : s.set(o, [n]);
  }
  return [...s].map(([n, a]) => ({ key: n, results: a }));
}
function X(r, e) {
  let t = 0;
  return r.map(
    (s, n) => `
        <div class="result-group" role="group" aria-labelledby="result-group-label-${n}">
          <div class="result-group-header" id="result-group-label-${n}" role="presentation">${O(s.key)}</div>
          ${s.results.map((a) => e(a, t++)).join("")}
        </div>
      `
  ).join("");
}
function ee(r) {
  if (!r)
    throw new Error("API URL is required");
  return new q(r);
}
const I = /^[a-z][a-z0-9+.-]*:/i, M = /* @__PURE__ */ new Set(["http:", "https:", "mailto:", "tel:"]);
function te(r) {
  if (typeof r != "string") return "";
  const e = r.replace(/^[\s\u0000-\u001f\u007f]+|[\s\u0000-\u001f\u007f]+$/g, "");
  if (e === "") return "";
  if (!I.test(e)) return e;
  let t;
  try {
    t = new URL(e);
  } catch {
    return "";
  }
  return M.has(t.protocol) ? e : "";
}
export {
  U as L,
  D as P,
  _ as S,
  G as a,
  J as b,
  Z as c,
  V as d,
  O as e,
  H as f,
  Y as g,
  ee as h,
  P as i,
  W as j,
  $ as k,
  g as l,
  k as m,
  K as n,
  Q as o,
  j as p,
  B as q,
  X as r,
  te as s,
  F as t
};
//# sourceMappingURL=url-safety-_AcJdOUn.js.map
