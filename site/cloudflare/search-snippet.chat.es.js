var A = Object.defineProperty;
var $ = (l, s, e) => s in l ? A(l, s, { enumerable: !0, configurable: !0, writable: !0, value: e }) : l[s] = e;
var n = (l, s, e) => $(l, typeof s != "symbol" ? s + "" : s, e);
import { s as B, m as p, e as o, g as f, c as b, f as q, L as V, p as x, a as S, b as g, d as k, h as M, i as L, P as T } from "./chunks/url-safety-_AcJdOUn.js";
const E = `
/* Chat container */
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
}

/* Messages area */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--search-snippet-spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--search-snippet-spacing-md);
}

.chat-messages::-webkit-scrollbar {
  width: 8px;
}

.chat-messages::-webkit-scrollbar-track {
  background: var(--search-snippet-surface);
}

.chat-messages::-webkit-scrollbar-thumb {
  background: var(--search-snippet-border-color);
  border-radius: var(--search-snippet-border-radius);
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: var(--search-snippet-text-secondary);
}

/* Message */
.chat-message {
  display: flex;
  gap: var(--search-snippet-spacing-sm);
  max-width: 85%;
  animation: slideIn var(--search-snippet-animation-duration) ease-out;
  animation-fill-mode: both;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.chat-message-user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.chat-message-assistant {
  align-self: flex-start;
}

.chat-message-system {
  align-self: center;
  max-width: 100%;
}

/* Message avatar */
.chat-message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: var(--search-snippet-font-size-sm);
  font-weight: var(--search-snippet-font-weight-bold);
  background: var(--search-snippet-primary-color);
  color: white;
}

.chat-message-assistant .chat-message-avatar {
  background: var(--search-snippet-surface);
  color: var(--search-snippet-text-color);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
}

/* Message content */
.chat-message-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--search-snippet-spacing-xs);
  max-width: 100%;
}

.chat-message-content ol, .chat-message-content ul {
  margin-inline-start: 16px;
}

.chat-message-content ol li, .chat-message-content ul li {
  padding-inline-start: 0;
}

.chat-message-bubble {
  padding: var(--search-snippet-spacing-sm) var(--search-snippet-spacing-md);
  border-radius: var(--search-snippet-border-radius);
  word-wrap: break-word;
  overflow-wrap: break-word;
  /* Isolate layout cost of bubble height changes during streaming so
     siblings don't reflow. */
  contain: layout style;
}

.chat-message-user .chat-message-bubble {
  background: var(--search-snippet-user-message-bg);
  color: var(--search-snippet-user-message-text);
  border-top-right-radius: var(--search-snippet-spacing-xs);
}

.chat-message-assistant .chat-message-bubble {
  background: var(--search-snippet-assistant-message-bg);
  color: var(--search-snippet-assistant-message-text);
  border-top-left-radius: var(--search-snippet-spacing-xs);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
}

.chat-message-system .chat-message-bubble {
  background: var(--search-snippet-system-message-bg);
  color: var(--search-snippet-system-message-text);
  text-align: center;
  font-size: var(--search-snippet-font-size-sm);
  padding: var(--search-snippet-spacing-xs) var(--search-snippet-spacing-md);
}

.chat-message-text {
  font-size: var(--search-snippet-font-size-base);
  line-height: 1.5;
  white-space: wrap;
}
.chat-message-text li{
  padding-inline-start: var(--search-snippet-spacing-md);
}

.chat-message-metadata {
  display: flex;
  align-items: center;
  gap: var(--search-snippet-spacing-sm);
  font-size: var(--search-snippet-font-size-sm);
  color: var(--search-snippet-text-secondary);
}

.chat-message-user .chat-message-metadata {
  justify-content: flex-end;
}

.chat-message-time {
  opacity: 0.7;
}

/* Streaming indicator */
.chat-streaming {
  display: flex;
  align-items: center;
  gap: var(--search-snippet-spacing-xs);
}

.chat-streaming-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  animation: pulse 1.4s ease-in-out infinite;
}

.chat-streaming-dot:nth-child(2) {
  animation-delay: 0.2s;
}

.chat-streaming-dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes pulse {
  0%, 80%, 100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  40% {
    opacity: 1;
    transform: scale(1);
  }
}

.chat-streaming .loading-text {
  margin-left: var(--search-snippet-spacing-xs);
}

/* Input area */
.chat-input-area {
  padding: var(--search-snippet-spacing-md);
  border-top: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  background: var(--search-snippet-surface);
}

.chat-input-wrapper {
  display: flex;
  gap: var(--search-snippet-spacing-sm);
  align-items: flex-end;
}

.chat-input {
  flex: 1;
  min-height: var(--search-snippet-input-height);
  max-height: 120px;
  padding: var(--search-snippet-spacing-sm) var(--search-snippet-spacing-md);
  font-family: var(--search-snippet-font-family);
  font-size: var(--search-snippet-font-size-base);
  line-height: var(--search-snippet-line-height);
  color: var(--search-snippet-text-color);
  background: var(--search-snippet-background);
  border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
  border-radius: var(--search-snippet-border-radius);
  outline: none;
  resize: vertical;
  transition: var(--search-snippet-transition);
}

.chat-input:focus {
  border-color: var(--search-snippet-primary-color);
  box-shadow: 0 0 0 3px var(--search-snippet-focus-ring);
}

.chat-input::placeholder {
  color: var(--search-snippet-text-secondary);
}

.chat-input:disabled {
  background: var(--search-snippet-surface);
  cursor: not-allowed;
  opacity: 0.6;
}

.chat-send-button {
  flex-shrink: 0;
  height: var(--search-snippet-input-height);
  padding: 0 var(--search-snippet-spacing-lg);
}

.chat-send-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Empty chat state */
.chat-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--search-snippet-spacing-xxl);
  gap: var(--search-snippet-spacing-md);
  color: var(--search-snippet-text-secondary);
  text-align: center;
  height: 100%;
}

.chat-empty-icon {
  width: 64px;
  height: 64px;
  opacity: 0.5;
}

.chat-empty-title {
  font-size: var(--search-snippet-font-size-lg);
  font-weight: var(--search-snippet-font-weight-medium);
  color: var(--search-snippet-text-color);
}

.chat-empty-description {
  font-size: var(--search-snippet-font-size-sm);
}

/* Code blocks in messages */
.chat-message-bubble pre {
  background: var(--search-snippet-surface);
  padding: var(--search-snippet-spacing-sm);
  border-radius: var(--search-snippet-border-radius);
  overflow-x: auto;
  font-family: var(--search-snippet-font-family-mono);
  font-size: var(--search-snippet-font-size-sm);
  margin: var(--search-snippet-spacing-xs) 0;
}

.chat-message-bubble code {
  font-family: var(--search-snippet-font-family-mono);
  font-size: 0.9em;
  background: var(--search-snippet-surface);
  padding: 2px 4px;
  border-radius: var(--search-snippet-border-radius);
}

.chat-message-bubble pre code {
  background: none;
  padding: 0;
}

/* Links in messages */
.chat-message-bubble a {
  color: var(--search-snippet-primary-color);
  text-decoration: underline;
}

.chat-message-bubble a:hover {
  text-decoration: none;
}
`;
function H(l) {
  let s = l;
  s = R(s), s = s.replace(/```([\s\S]*?)```/g, (r, h) => `<pre><code>${h.trim()}</code></pre>`);
  const e = s.split(`
`), t = [];
  let i = !1, a = "";
  for (let r = 0; r < e.length; r++) {
    const h = e[r], c = h.match(/^(#{1,6})\s+(.+)$/);
    if (c) {
      const d = c[1].length, I = c[2];
      t.push(`<h${d}>${m(I)}</h${d}>`);
      continue;
    }
    if (h.match(/^---+$/)) {
      t.push("<hr />");
      continue;
    }
    if (h.match(/^>\s+/)) {
      const d = h.replace(/^>\s+/, "");
      t.push(`<blockquote>${m(d)}</blockquote>`);
      continue;
    }
    const u = h.match(/^[-*]\s+(.+)$/);
    if (u) {
      (!i || a !== "ul") && (i && t.push(`</${a}>`), t.push("<ul>"), i = !0, a = "ul"), t.push(`<li>${m(u[1])}</li>`);
      continue;
    }
    const v = h.match(/^\d+\.\s+(.+)$/);
    if (v) {
      (!i || a !== "ol") && (i && t.push(`</${a}>`), t.push("<ol>"), i = !0, a = "ol"), t.push(`<li>${m(v[1])}</li>`);
      continue;
    }
    if (i && (t.push(`</${a}>`), i = !1, a = ""), h.trim() === "") {
      t.push("<br />");
      continue;
    }
    t.push(`<p>${m(h)}</p>`);
  }
  return i && t.push(`</${a}>`), t.join(`
`);
}
function m(l) {
  let s = l;
  return s = s.replace(/`([^`]+)`/g, "<code>$1</code>"), s = s.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>"), s = s.replace(/___(.+?)___/g, "<strong><em>$1</em></strong>"), s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"), s = s.replace(/__(.+?)__/g, "<strong>$1</strong>"), s = s.replace(/\*(.+?)\*/g, "<em>$1</em>"), s = s.replace(/_(.+?)_/g, "<em>$1</em>"), s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (e, t, i) => {
    const a = B(i);
    return a ? `<a href="${a}" target="_blank" rel="noopener noreferrer">${t}</a>` : t;
  }), s;
}
function R(l) {
  const s = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  return l.replace(/[&<>"']/g, (e) => s[e] || e);
}
const O = 64;
class z {
  constructor(s, e, t) {
    n(this, "container");
    n(this, "client");
    n(this, "props");
    n(this, "translations");
    n(this, "inputElement", null);
    n(this, "messagesContainer", null);
    n(this, "sendButton", null);
    n(this, "messages", []);
    n(this, "isStreaming", !1);
    n(this, "currentStreamingMessageId", null);
    n(this, "currentChatAbortController", null);
    n(this, "loadingMessageInterval", null);
    n(this, "loadingMessageIndex", 0);
    n(this, "pendingScrollFrame", null);
    // Event handler references for cleanup
    n(this, "handleInputResize", null);
    n(this, "handleInputKeydown", null);
    n(this, "handleSendClick", null);
    this.container = s, this.client = e, this.props = t, this.translations = p(t.translations), this.render(), this.attachEventListeners();
  }
  /**
   * Render the chat interface
   */
  render() {
    const s = this.translations;
    this.container.innerHTML = `
      <div class="chat-container">
        <div class="chat-messages">
          ${this.renderEmptyStateHTML()}
        </div>
        <div class="chat-input-area">
          <div class="chat-input-wrapper">
            <textarea
              class="chat-input"
              placeholder="${o(this.props.placeholder || s.chatPlaceholder)}"
              aria-label="${o(s.chatInputAriaLabel)}"
              style="height: 40px;"
              rows="1"
            ></textarea>
            <button class="button chat-send-button" aria-label="${o(s.sendButtonAriaLabel)}">
              <span>${o(s.sendButtonLabel)}</span>
            </button>
          </div>
        </div>
      </div>
    `, this.messagesContainer = this.container.querySelector(".chat-messages"), this.inputElement = this.container.querySelector(".chat-input"), this.sendButton = this.container.querySelector(".chat-send-button");
  }
  renderEmptyStateHTML() {
    const s = this.translations;
    return `
      <div class="chat-empty">
        <svg class="chat-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <div class="chat-empty-title">${o(s.chatEmptyTitle)}</div>
        <div class="chat-empty-description">
          ${o(s.chatEmptyDescription)}
        </div>
      </div>
    `;
  }
  /**
   * Attach event listeners
   */
  attachEventListeners() {
    !this.inputElement || !this.sendButton || (this.handleInputResize = (s) => {
      const e = s.target;
      e.style.height = "auto", e.style.height = `${e.scrollHeight}px`;
    }, this.inputElement.addEventListener("input", this.handleInputResize), this.handleInputKeydown = (s) => {
      s.key === "Enter" && !s.shiftKey && (s.preventDefault(), this.handleSendMessage());
    }, this.inputElement.addEventListener("keydown", this.handleInputKeydown), this.handleSendClick = () => {
      this.handleSendMessage();
    }, this.sendButton.addEventListener("click", this.handleSendClick));
  }
  /**
   * Handle send message
   */
  async handleSendMessage() {
    if (!this.inputElement || this.isStreaming) return;
    const s = this.inputElement.value.trim();
    s.length !== 0 && (this.inputElement.value = "", this.inputElement.style.height = "auto", await this.sendMessage(s));
  }
  /**
   * Send a message
   */
  async sendMessage(s) {
    const e = this.messages.map((c) => ({
      role: c.role,
      content: c.content
    })), t = this.resolveQueryRewriteOption(e), i = {
      id: f("msg"),
      role: "user",
      content: s,
      timestamp: Date.now()
    };
    this.addMessage(i), this.renderMessages(!0), this.setStreamingState(!0);
    const a = f("msg"), r = {
      id: a,
      role: "assistant",
      content: "",
      timestamp: Date.now()
    };
    this.addMessage(r), this.currentStreamingMessageId = a, this.renderMessages(!0);
    const h = new AbortController();
    this.currentChatAbortController = h;
    try {
      const c = this.client.chat(s, {
        history: e,
        queryRewrite: t,
        signal: h.signal
      });
      let u = "";
      for await (const d of c)
        if (d.type === "text" && d.message)
          u += d.message, this.updateStreamingMessage(a, u);
        else if (d.type === "error") {
          this.showErrorInMessage(
            a,
            d.message || this.translations.unknownError
          );
          break;
        }
      const v = this.messages.findIndex((d) => d.id === a);
      v !== -1 && (this.messages[v].content = u), this.container.dispatchEvent(b("message", { message: r }));
    } catch (c) {
      this.showErrorInMessage(a, c.message), this.container.dispatchEvent(
        b("error", {
          error: {
            message: c.message,
            code: "CHAT_ERROR"
          }
        })
      );
    } finally {
      // A canceled turn must not unlock a newer request after a reset.
      if (this.currentChatAbortController === h) {
        this.currentChatAbortController = null;
        this.setStreamingState(!1);
        this.renderMessages();
        this.currentStreamingMessageId = null;
      }
    }
  }
  /**
   * Resolve `chatQueryRewrite` from props into the value passed to
   * `AISearchClient.chat`. Query rewriting is gated on having at least one
   * prior turn — there is nothing to rewrite against on the first message.
   * `chatQueryRewrite.enabled === false` opts out unconditionally.
   */
  resolveQueryRewriteOption(s) {
    const e = this.props.chatQueryRewrite;
    return e?.enabled === !1 || s.length === 0 ? !1 : e && (e.model !== void 0 || e.rewritePrompt !== void 0) ? { model: e.model, rewritePrompt: e.rewritePrompt } : !0;
  }
  /**
   * Add a message to the chat
   */
  addMessage(s) {
    this.messages.push(s), this.renderMessages();
  }
  /**
   * Update streaming message content.
   *
   * During streaming this performs a surgical DOM update on the streaming
   * bubble only — no full message-list re-render. Content is written as plain
   * text (escaped via textContent) to avoid markdown structural flips that
   * cause height jumps. Markdown is applied once the stream completes via the
   * final `renderMessages()` call in `sendMessage`'s `finally` block.
   */
  updateStreamingMessage(s, e) {
    const t = this.messages.findIndex((i) => i.id === s);
    t !== -1 && (this.messages[t].content = e, this.updateStreamingMessageDOM(s, e) || this.renderMessages(!0));
  }
  /**
   * Surgically update the streaming bubble's text node. Returns true on
   * success, false if the target nodes weren't found (caller should fall back
   * to a full re-render).
   */
  updateStreamingMessageDOM(s, e) {
    if (!this.messagesContainer)
      return !1;
    const t = this.messagesContainer.querySelector(
      `[data-message-id="${CSS.escape(s)}"]`
    );
    if (!t)
      return !1;
    const i = t.querySelector(".chat-message-bubble");
    if (!i)
      return !1;
    const a = this.isNearBottom();
    let r = i.querySelector(".chat-message-text");
    if (!r) {
      const h = document.createElement("div");
      h.className = "chat-message-text";
      const c = i.querySelector(".chat-streaming");
      c ? i.insertBefore(h, c) : i.appendChild(h), r = h;
    }
    return r.textContent = e, a && this.scheduleScrollToBottom(), !0;
  }
  /**
   * Show error in message
   */
  showErrorInMessage(s, e) {
    const t = this.messages.findIndex((i) => i.id === s);
    t !== -1 && (this.messages[t].content = `${this.translations.errorPrefix} ${e}`, this.renderMessages());
  }
  /**
   * Render all messages. Forces a scroll to bottom regardless of current
   * scroll position; called only on full-list mutations (add, clear, set,
   * end-of-stream final render, prop changes), not on per-token updates.
   */
  renderMessages(s = !1) {
    if (!this.messagesContainer) return;
    if (this.messages.length === 0) {
      this.messagesContainer.innerHTML = this.renderEmptyStateHTML();
      return;
    }
    const e = this.messages.map(
      (t) => this.renderMessage(t, s && t.id === this.currentStreamingMessageId)
    ).join("");
    this.messagesContainer.innerHTML = e, this.scheduleScrollToBottom();
  }
  /**
   * Render a single message
   */
  renderMessage(s, e = !1) {
    const t = this.translations, i = `chat-message-${s.role}`, a = s.role === "user" ? t.userAvatar : t.assistantAvatar, r = t.loadingMessages[this.loadingMessageIndex] ?? "", h = s.content ? e ? o(s.content) : H(s.content) : "";
    return `
      <div class="chat-message ${i}" data-message-id="${o(s.id)}">
        <div class="chat-message-avatar">${o(a)}</div>
        <div class="chat-message-content">
          <div class="chat-message-bubble">
            ${h ? `<div class="chat-message-text">${h}</div>` : ""}
            ${e ? `<div class="chat-streaming"><span class="chat-streaming-dot"></span><span class="chat-streaming-dot"></span><span class="chat-streaming-dot"></span><span class="loading-text">${o(r)}</span></div>` : ""}
          </div>
          <div class="chat-message-metadata">
            <span class="chat-message-time">${o(q(s.timestamp, this.translations))}</span>
          </div>
        </div>
      </div>
    `;
  }
  /**
   * True when the user is within `BOTTOM_FOLLOW_THRESHOLD_PX` of the bottom
   * of the messages list. Used to decide whether to auto-follow the stream
   * or leave the user where they scrolled.
   */
  isNearBottom() {
    const s = this.messagesContainer;
    return s ? s.scrollHeight - s.scrollTop - s.clientHeight < O : !0;
  }
  /**
   * Schedule a single scroll-to-bottom on the next animation frame. Multiple
   * calls within the same frame are coalesced into one DOM write. The "should
   * I scroll?" decision is gated by callers — `updateStreamingMessageDOM`
   * only calls this when the user is near the bottom; full re-renders always
   * call it.
   */
  scheduleScrollToBottom() {
    this.messagesContainer && this.pendingScrollFrame === null && (this.pendingScrollFrame = requestAnimationFrame(() => {
      this.pendingScrollFrame = null;
      const s = this.messagesContainer;
      s && (s.scrollTop = s.scrollHeight);
    }));
  }
  /**
   * Set streaming state
   */
  setStreamingState(s) {
    this.isStreaming = s, this.inputElement && (this.inputElement.disabled = s), this.sendButton && (this.sendButton.disabled = s, this.sendButton.innerHTML = s ? '<div class="loading"></div>' : `<span>${o(this.translations.sendButtonLabel)}</span>`), s ? this.startLoadingMessages() : this.clearLoadingMessages();
  }
  startLoadingMessages() {
    this.clearLoadingMessages();
    const s = this.translations.loadingMessages;
    this.loadingMessageIndex = Math.floor(Math.random() * s.length), this.loadingMessageInterval = setInterval(() => {
      const e = this.translations.loadingMessages;
      if (this.loadingMessageIndex = (this.loadingMessageIndex + 1) % e.length, !this.isStreaming) return;
      this.updateLoadingTextDOM(e[this.loadingMessageIndex] ?? "") || this.renderMessages(!0);
    }, V);
  }
  /**
   * Update the rotating loading-text label inside the currently-streaming
   * bubble only. Returns true on success, false if the target wasn't found.
   */
  updateLoadingTextDOM(s) {
    if (!this.messagesContainer || !this.currentStreamingMessageId)
      return !1;
    const e = this.messagesContainer.querySelector(
      `[data-message-id="${CSS.escape(this.currentStreamingMessageId)}"]`
    );
    if (!e) return !1;
    const t = e.querySelector(".chat-streaming .loading-text");
    return t ? (t.textContent = s, !0) : !1;
  }
  clearLoadingMessages() {
    this.loadingMessageInterval && (clearInterval(this.loadingMessageInterval), this.loadingMessageInterval = null);
  }
  /**
   * Get all messages
   */
  getMessages() {
    return [...this.messages];
  }
  /**
   * Clear all messages. Aborts any in-flight stream and resets the input UI.
   */
  clearMessages() {
    this.currentChatAbortController && (this.currentChatAbortController.abort(), this.currentChatAbortController = null), this.isStreaming && (this.setStreamingState(!1), this.currentStreamingMessageId = null), this.pendingScrollFrame !== null && (cancelAnimationFrame(this.pendingScrollFrame), this.pendingScrollFrame = null), this.messages = [], this.renderMessages();
  }
  /**
   * Set messages (for restoring history)
   */
  setMessages(s) {
    this.messages = [...s], this.renderMessages();
  }
  /**
   * Update the props (e.g. placeholder / translations) and re-render.
   *
   * Safe to call at any time: existing messages and streaming state are
   * preserved; listeners on the old DOM are removed and re-attached to the
   * newly rendered elements.
   */
  setProps(s) {
    this.props = s, this.translations = p(s.translations), this.detachEventListeners(), this.render(), this.attachEventListeners(), this.renderMessages(this.isStreaming), this.isStreaming && this.setStreamingState(!0);
  }
  detachEventListeners() {
    this.inputElement && (this.handleInputResize && this.inputElement.removeEventListener("input", this.handleInputResize), this.handleInputKeydown && this.inputElement.removeEventListener("keydown", this.handleInputKeydown)), this.sendButton && this.handleSendClick && this.sendButton.removeEventListener("click", this.handleSendClick), this.handleInputResize = null, this.handleInputKeydown = null, this.handleSendClick = null;
  }
  /**
   * Destroy and cleanup
   */
  destroy() {
    this.currentChatAbortController && (this.currentChatAbortController.abort(), this.currentChatAbortController = null), this.clearLoadingMessages(), this.pendingScrollFrame !== null && (cancelAnimationFrame(this.pendingScrollFrame), this.pendingScrollFrame = null), this.isStreaming && this.client.cancelAllRequests(), this.inputElement && (this.handleInputResize && this.inputElement.removeEventListener("input", this.handleInputResize), this.handleInputKeydown && this.inputElement.removeEventListener("keydown", this.handleInputKeydown)), this.sendButton && this.handleSendClick && this.sendButton.removeEventListener("click", this.handleSendClick), this.handleInputResize = null, this.handleInputKeydown = null, this.handleSendClick = null;
  }
}
const w = "chat-bubble-snippet";
class P extends HTMLElement {
  constructor() {
    super();
    n(this, "shadow");
    n(this, "client", null);
    n(this, "chatView", null);
    n(this, "container", null);
    n(this, "isExpanded", !1);
    n(this, "isMinimized", !1);
    n(this, "translationsOverride", null);
    n(this, "resolvedTranslations", p(null));
    n(this, "chatQueryRewriteOverride", null);
    // Event handler references for cleanup
    n(this, "handleBubbleClick", null);
    n(this, "handleCloseClick", null);
    n(this, "handleMinimizeClick", null);
    n(this, "handleClearClick", null);
    this.shadow = this.attachShadow({ mode: "open" });
  }
  static get observedAttributes() {
    return [
      "api-url",
      "placeholder",
      "theme",
      "hide-branding",
      "translations",
      "chat-query-rewrite"
    ];
  }
  connectedCallback() {
    this.syncTranslationsFromAttribute(), this.render(), this.initializeClient(), this.dispatchEvent(b("ready", void 0));
  }
  disconnectedCallback() {
    this.cleanup();
  }
  attributeChangedCallback(e, t, i) {
    t !== i && (e === "api-url" ? this.initializeClient() : e === "theme" ? this.updateTheme(i) : e === "translations" && (this.syncTranslationsFromAttribute(), this.isConnected && this.rerenderAfterTranslationsChange()));
  }
  /**
   * Get the current translations object.
   */
  get translations() {
    return this.translationsOverride;
  }
  /**
   * Override AI Search query rewriting on subsequent chat turns. Setting
   * `null` falls back to parsing the `chat-query-rewrite` attribute.
   */
  get chatQueryRewrite() {
    return this.chatQueryRewriteOverride;
  }
  set chatQueryRewrite(e) {
    this.chatQueryRewriteOverride = e ?? null, this.chatView && this.chatView.setProps(this.getProps());
  }
  /**
   * Override any user-facing string. Omitted keys fall back to English defaults.
   */
  set translations(e) {
    this.translationsOverride = e ?? null, this.resolvedTranslations = p(this.translationsOverride), this.isConnected && this.rerenderAfterTranslationsChange();
  }
  syncTranslationsFromAttribute() {
    if (this.translationsOverride) {
      this.resolvedTranslations = p(this.translationsOverride);
      return;
    }
    const e = x(
      this.getAttribute("translations"),
      "ChatBubbleSnippet"
    );
    this.resolvedTranslations = p(e);
  }
  rerenderAfterTranslationsChange() {
    const e = this.isExpanded, t = this.isMinimized;
    this.removeEventListeners();
    const i = this.chatView ? this.shadow.querySelector(".chat-content") : null;
    i?.parentNode && i.parentNode.removeChild(i), this.render(), e && (this.shadow.querySelector(".bubble-button")?.classList.add("hidden"), this.shadow.querySelector(".chat-window")?.classList.add("expanded"), t && this.shadow.querySelector(".chat-window")?.classList.add("minimized"));
    const a = this.shadow.querySelector(".chat-window");
    if (this.chatView && i && a) {
      const r = a.querySelector(".chat-content");
      r ? a.replaceChild(i, r) : a.appendChild(i), this.chatView.setProps(this.getProps());
    } else e && this.initializeChatView();
  }
  getProps() {
    const e = this.resolvedTranslations;
    return {
      apiUrl: g(this.getAttribute("api-url"), ""),
      placeholder: g(this.getAttribute("placeholder"), e.chatPlaceholder),
      theme: g(this.getAttribute("theme"), "auto"),
      hideBranding: S(this.getAttribute("hide-branding"), !1),
      translations: this.translationsOverride ?? void 0,
      chatQueryRewrite: this.resolveChatQueryRewrite()
    };
  }
  resolveChatQueryRewrite() {
    return this.chatQueryRewriteOverride !== null ? this.chatQueryRewriteOverride : k(
      this.getAttribute("chat-query-rewrite"),
      "ChatBubbleSnippet"
    );
  }
  initializeClient() {
    const e = this.getProps();
    if (!e.apiUrl) {
      console.error("ChatBubbleSnippet: api-url attribute is required"), this.client = null;
      return;
    }
    try {
      this.client = M(e.apiUrl);
    } catch (t) {
      console.error("ChatBubbleSnippet:", t);
    }
  }
  render() {
    const e = document.createElement("style");
    e.textContent = `${L}
${E}
${this.getBubbleStyles()}`, this.container = document.createElement("div"), this.container.className = "chat-bubble-widget", this.container.innerHTML = this.getBaseHTML(), this.shadow.innerHTML = "", this.shadow.appendChild(e), this.shadow.appendChild(this.container), this.attachEventListeners();
  }
  getBubbleStyles() {
    return `
      .chat-bubble-widget {
        position: var(--chat-bubble-position);
        bottom: var(--chat-bubble-button-bottom);
        right: var(--chat-bubble-button-right);
        z-index: var(--chat-bubble-button-z-index);
        font-family: var(--search-snippet-font-family);
        font-size: var(--search-snippet-font-size-base);
      }

      .bubble-button {
        width: var(--chat-bubble-button-size);
        height: var(--chat-bubble-button-size);
        border-radius: var(--chat-bubble-button-radius);
        background: var(--search-snippet-primary-color);
        border: none;
        cursor: pointer;
        box-shadow: var(--chat-bubble-button-shadow);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        position: relative;
      }

      .bubble-button:hover {
        background: var(--search-snippet-primary-hover);
        transform: scale(1.05);
      }

      .bubble-button svg {
        width: var(--chat-bubble-button-icon-size);
        height: var(--chat-bubble-button-icon-size);
        color: var(--chat-bubble-button-icon-color);
      }

      .bubble-button.hidden {
        opacity: 0;
        pointer-events: none;
        transform: scale(0);
      }

      .chat-window {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 380px;
        height: 500px;
        background: var(--search-snippet-background);
        border-radius: var(--search-snippet-border-radius);
        box-shadow: var(--chat-bubble-window-shadow);
        display: flex;
        flex-direction: column;
        opacity: 0;
        transform: scale(0.8) translateY(20px);
        transform-origin: bottom right;
        transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        pointer-events: none;
        overflow: hidden;
        border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
      }

      .chat-window.expanded {
        opacity: 1;
        transform: scale(1) translateY(0);
        pointer-events: auto;
      }

      .chat-window.minimized {
        height: 58px;
        overflow: hidden;
      }

      .chat-header {
        background: var(--search-snippet-surface);
        padding: var(--search-snippet-spacing-md);
        border-bottom: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
      }

      .chat-header-title {
        font-weight: var(--search-snippet-font-weight-bold);
        color: var(--search-snippet-text-color);
        display: flex;
        align-items: center;
        gap: var(--search-snippet-spacing-sm);
        font-size: var(--search-snippet-font-size-lg);
      }

      .chat-header-title svg {
        width: 20px;
        height: 20px;
      }

      .chat-header-actions {
        display: flex;
        gap: var(--search-snippet-spacing-xs);
      }

      .icon-button {
        width: 32px;
        height: 32px;
        border: none;
        background: transparent;
        border-radius: var(--search-snippet-border-radius);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background var(--search-snippet-transition-fast);
        color: var(--search-snippet-text-color);
      }

      .icon-button:hover {
        background: var(--search-snippet-hover-background);
      }

      .icon-button svg {
        width: 18px;
        height: 18px;
      }

      .chat-content {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      @media (max-width: 480px) {
        .chat-window {
          width: calc(100vw - 40px);
          max-width: 400px;
        }
      }
    `;
  }
  getBaseHTML() {
    const e = this.getProps(), t = this.resolvedTranslations, i = e.hideBranding ? "" : `<div class="powered-by">${T}</div>`;
    return `
      <button class="bubble-button" aria-label="${o(t.openChatAriaLabel)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </button>
      <div class="chat-window">
        <div class="chat-header">
          <div class="chat-header-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>${o(t.chatTitle)}</span>
          </div>
          <div class="chat-header-actions">
            <button class="icon-button clear-button" aria-label="${o(t.clearHistoryAriaLabel)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
            <button class="icon-button minimize-button" aria-label="${o(t.minimizeAriaLabel)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
            <button class="icon-button close-button" aria-label="${o(t.closeAriaLabel)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
        <div class="chat-content"></div>
        ${i}
      </div>
    `;
  }
  attachEventListeners() {
    const e = this.shadow.querySelector(".bubble-button"), t = this.shadow.querySelector(".close-button"), i = this.shadow.querySelector(".minimize-button"), a = this.shadow.querySelector(".clear-button");
    this.handleBubbleClick = () => this.toggleChat(), this.handleCloseClick = () => this.closeChat(), this.handleMinimizeClick = () => this.toggleMinimize(), this.handleClearClick = () => this.clearChat(), e?.addEventListener("click", this.handleBubbleClick), t?.addEventListener("click", this.handleCloseClick), i?.addEventListener("click", this.handleMinimizeClick), a?.addEventListener("click", this.handleClearClick);
  }
  removeEventListeners() {
    const e = this.shadow.querySelector(".bubble-button"), t = this.shadow.querySelector(".close-button"), i = this.shadow.querySelector(".minimize-button"), a = this.shadow.querySelector(".clear-button");
    this.handleBubbleClick && e?.removeEventListener("click", this.handleBubbleClick), this.handleCloseClick && t?.removeEventListener("click", this.handleCloseClick), this.handleMinimizeClick && i?.removeEventListener("click", this.handleMinimizeClick), this.handleClearClick && a?.removeEventListener("click", this.handleClearClick), this.handleBubbleClick = null, this.handleCloseClick = null, this.handleMinimizeClick = null, this.handleClearClick = null;
  }
  toggleChat() {
    this.isExpanded = !this.isExpanded;
    const e = this.shadow.querySelector(".bubble-button"), t = this.shadow.querySelector(".chat-window");
    this.isExpanded ? (e?.classList.add("hidden"), t?.classList.add("expanded"), this.initializeChatView()) : (e?.classList.remove("hidden"), t?.classList.remove("expanded"));
  }
  closeChat() {
    this.isExpanded = !1, this.isMinimized = !1;
    const e = this.shadow.querySelector(".bubble-button"), t = this.shadow.querySelector(".chat-window");
    e?.classList.remove("hidden"), t?.classList.remove("expanded", "minimized");
  }
  toggleMinimize() {
    this.isMinimized = !this.isMinimized;
    const e = this.shadow.querySelector(".chat-window");
    this.isMinimized ? e?.classList.add("minimized") : e?.classList.remove("minimized");
  }
  initializeChatView() {
    if (this.chatView) return;
    const e = this.shadow.querySelector(".chat-content");
    if (!e) return;
    if (!this.client) {
      const i = this.resolvedTranslations;
      e.innerHTML = `
        <div style="padding: 16px; color: var(--search-snippet-error-color, #ef4444); font-family: var(--search-snippet-font-family, sans-serif); font-size: var(--search-snippet-font-size-base, 14px);">
          <strong>${o(i.errorPrefix)}</strong> ${o(i.missingApiUrlError)}
        </div>
      `;
      return;
    }
    const t = this.getProps();
    this.chatView = new z(e, this.client, t);
  }
  updateTheme(e) {
    (e === "light" || e === "dark" ? e : null) === null && this.hasAttribute("theme") && this.getAttribute("theme") !== "auto" && this.removeAttribute("theme");
  }
  cleanup() {
    this.removeEventListeners(), this.client && this.client.cancelAllRequests(), this.chatView && this.chatView.destroy();
  }
  // Public API
  clearChat() {
    this.chatView?.clearMessages();
  }
  async sendMessage(e) {
    this.chatView && await this.chatView.sendMessage(e);
  }
  getMessages() {
    return this.chatView?.getMessages() || [];
  }
}
customElements.get(w) || customElements.define(w, P);
const C = "chat-page-snippet", y = "chat-page-sessions";
class D extends HTMLElement {
  constructor() {
    super();
    n(this, "shadow");
    n(this, "client", null);
    n(this, "chatView", null);
    n(this, "container", null);
    n(this, "sessions", []);
    n(this, "currentSessionId", null);
    n(this, "sidebarCollapsed", !1);
    n(this, "translationsOverride", null);
    n(this, "resolvedTranslations", p(null));
    n(this, "chatQueryRewriteOverride", null);
    // Event handler references for cleanup
    n(this, "handleClearClick", null);
    n(this, "handleNewChatClick", null);
    n(this, "handleToggleSidebarClick", null);
    n(this, "handleChatListClick", null);
    n(this, "handleMessageEvent", null);
    this.shadow = this.attachShadow({ mode: "open" }), this.loadSessions();
  }
  static get observedAttributes() {
    return [
      "api-url",
      "placeholder",
      "theme",
      "hide-branding",
      "translations",
      "chat-query-rewrite"
    ];
  }
  connectedCallback() {
    this.syncTranslationsFromAttribute(), this.render(), this.initializeClient(), this.setupView(), this.dispatchEvent(b("ready", void 0));
  }
  disconnectedCallback() {
    this.saveCurrentSession(), this.cleanup();
  }
  attributeChangedCallback(e, t, i) {
    t !== i && (e === "api-url" ? (this.initializeClient(), this.setupView()) : e === "theme" ? this.updateTheme(i) : e === "translations" && (this.syncTranslationsFromAttribute(), this.isConnected && this.rerenderAfterTranslationsChange()));
  }
  /**
   * Get the current translations object.
   */
  get translations() {
    return this.translationsOverride;
  }
  /**
   * Override AI Search query rewriting on subsequent chat turns. Setting
   * `null` falls back to parsing the `chat-query-rewrite` attribute.
   */
  get chatQueryRewrite() {
    return this.chatQueryRewriteOverride;
  }
  set chatQueryRewrite(e) {
    this.chatQueryRewriteOverride = e ?? null, this.chatView && this.chatView.setProps(this.getProps());
  }
  /**
   * Override any user-facing string. Omitted keys fall back to English defaults.
   */
  set translations(e) {
    this.translationsOverride = e ?? null, this.resolvedTranslations = p(this.translationsOverride), this.refreshDefaultSessionTitles(), this.isConnected && this.rerenderAfterTranslationsChange();
  }
  syncTranslationsFromAttribute() {
    if (this.translationsOverride) {
      this.resolvedTranslations = p(this.translationsOverride), this.refreshDefaultSessionTitles();
      return;
    }
    const e = x(this.getAttribute("translations"), "ChatPageSnippet");
    this.resolvedTranslations = p(e), this.refreshDefaultSessionTitles();
  }
  /**
   * Replace the stored title of any still-default-titled session with the
   * current `newChatButton` translation, so the sidebar reflects the active
   * language after a translations change.
   */
  refreshDefaultSessionTitles() {
    if (this.sessions.length === 0) return;
    const e = this.resolvedTranslations.newChatButton;
    let t = !1;
    for (const i of this.sessions)
      i.titleIsDefault && i.title !== e && (i.title = e, t = !0);
    t && this.saveSessions();
  }
  rerenderAfterTranslationsChange() {
    this.removeEventListeners();
    const e = this.chatView ? this.shadow.querySelector(".container") : null;
    e?.parentNode && e.parentNode.removeChild(e), this.render(), this.attachEventListeners(), this.renderChatList();
    const t = this.shadow.querySelector(".chat-page-content");
    if (this.chatView && e && t) {
      const i = t.querySelector(".container");
      i ? t.replaceChild(e, i) : t.appendChild(e), this.chatView.setProps(this.getProps()), this.handleMessageEvent = () => {
        this.saveCurrentSession(), this.updateSessionTitle(), this.renderChatList();
      }, e.addEventListener("message", this.handleMessageEvent);
    }
  }
  getProps() {
    const e = this.resolvedTranslations;
    return {
      apiUrl: g(this.getAttribute("api-url"), ""),
      placeholder: g(this.getAttribute("placeholder"), e.chatPlaceholder),
      theme: g(this.getAttribute("theme"), "auto"),
      hideBranding: S(this.getAttribute("hide-branding"), !1),
      translations: this.translationsOverride ?? void 0,
      chatQueryRewrite: this.resolveChatQueryRewrite()
    };
  }
  resolveChatQueryRewrite() {
    return this.chatQueryRewriteOverride !== null ? this.chatQueryRewriteOverride : k(
      this.getAttribute("chat-query-rewrite"),
      "ChatPageSnippet"
    );
  }
  initializeClient() {
    const e = this.getProps();
    if (!e.apiUrl) {
      console.error("ChatPageSnippet: api-url attribute is required"), this.client = null;
      return;
    }
    try {
      this.client = M(e.apiUrl);
    } catch (t) {
      console.error("ChatPageSnippet:", t);
    }
  }
  render() {
    const e = document.createElement("style");
    e.textContent = `${L}
${E}
${this.getPageStyles()}`, this.container = document.createElement("div"), this.container.className = "chat-page-container", this.container.innerHTML = this.getBaseHTML(), this.shadow.innerHTML = "", this.shadow.appendChild(e), this.shadow.appendChild(this.container), this.attachEventListeners();
  }
  getPageStyles() {
    return `
      :host {
        display: block;
        width: 100%;
        height: 100vh;
      }

      .chat-page-container {
        display: flex;
        height: 100%;
        background: var(--search-snippet-background);
      }

      /* Sidebar styles */
      .chat-sidebar {
        width: 280px;
        min-width: 280px;
        background: var(--search-snippet-surface);
        border-right: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        display: flex;
        flex-direction: column;
        transition: var(--search-snippet-transition);
        overflow: hidden;
      }

      .chat-sidebar.collapsed {
        width: 0;
        min-width: 0;
        border-right: none;
      }

      .sidebar-header {
        padding: var(--search-snippet-spacing-lg);
        border-bottom: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
        height: 69px;
      }

      .sidebar-title {
        font-size: var(--search-snippet-font-size-lg);
        font-weight: var(--search-snippet-font-weight-bold);
        color: var(--search-snippet-text-color);
      }

      .new-chat-button {
        width: 100%;
        height: var(--search-snippet-button-height);
        margin: var(--search-snippet-spacing-md) var(--search-snippet-spacing-lg);
        padding: 0 var(--search-snippet-spacing-lg);
        font-family: var(--search-snippet-font-family);
        font-size: var(--search-snippet-font-size-base);
        font-weight: var(--search-snippet-font-weight-medium);
        color: #fff;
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
        box-sizing: border-box;
        width: calc(100% - var(--search-snippet-spacing-lg) * 2);
      }

      .new-chat-button:hover {
        opacity: 0.9;
      }

      .new-chat-button svg {
        width: 16px;
        height: 16px;
      }

      .chat-list {
        flex: 1;
        overflow-y: auto;
        padding: var(--search-snippet-spacing-sm);
      }

      .chat-list-item {
        display: flex;
        align-items: center;
        padding: var(--search-snippet-spacing-md) var(--search-snippet-spacing-lg);
        margin-bottom: var(--search-snippet-spacing-xs);
        border-radius: var(--search-snippet-border-radius);
        cursor: pointer;
        transition: var(--search-snippet-transition);
        gap: var(--search-snippet-spacing-sm);
      }

      .chat-list-item:hover {
        background: var(--search-snippet-hover-background);
      }

      .chat-list-item.active {
        background: var(--search-snippet-hover-background);
        border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
      }

      .chat-list-item-content {
        flex: 1;
        min-width: 0;
      }

      .chat-list-item-title {
        font-size: var(--search-snippet-font-size-base);
        font-weight: var(--search-snippet-font-weight-medium);
        color: var(--search-snippet-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .chat-list-item-date {
        font-size: var(--search-snippet-font-size-sm);
        color: var(--search-snippet-text-secondary);
        margin-top: 2px;
      }

      .chat-list-item-delete {
        opacity: 0;
        background: none;
        border: none;
        padding: var(--search-snippet-spacing-xs);
        cursor: pointer;
        color: var(--search-snippet-text-secondary);
        border-radius: var(--search-snippet-border-radius-sm);
        transition: var(--search-snippet-transition);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .chat-list-item:hover .chat-list-item-delete {
        opacity: 1;
      }

      .chat-list-item-delete:hover {
        background: var(--search-snippet-error-background, rgba(239, 68, 68, 0.1));
        color: var(--search-snippet-error-color, #ef4444);
      }

      .chat-list-item-delete svg {
        width: 14px;
        height: 14px;
      }

      .chat-list-empty {
        padding: var(--search-snippet-spacing-xl);
        text-align: center;
        color: var(--search-snippet-text-secondary);
        font-size: var(--search-snippet-font-size-sm);
      }

      /* Main content area */
      .chat-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .chat-page-header {
        background: var(--search-snippet-surface);
        padding: var(--search-snippet-spacing-lg);
        border-bottom: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
      }

      .chat-page-header-left {
        display: flex;
        align-items: center;
        gap: var(--search-snippet-spacing-md);
      }

      .toggle-sidebar-button {
        width: 36px;
        height: 36px;
        padding: 0;
        font-family: var(--search-snippet-font-family);
        color: var(--search-snippet-text-color);
        background: var(--search-snippet-background);
        border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        border-radius: var(--search-snippet-border-radius);
        cursor: pointer;
        outline: none;
        transition: var(--search-snippet-transition);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .toggle-sidebar-button:hover {
        background: var(--search-snippet-hover-background);
      }

      .toggle-sidebar-button svg {
        width: 18px;
        height: 18px;
      }

      .chat-page-header-title {
        font-size: var(--search-snippet-font-size-xl);
        font-weight: var(--search-snippet-font-weight-bold);
        color: var(--search-snippet-text-color);
        display: flex;
        align-items: center;
        gap: var(--search-snippet-spacing-md);
      }

      .chat-page-header-title svg {
        width: 28px;
        height: 28px;
      }

      .chat-page-header-actions {
        display: flex;
        gap: var(--search-snippet-spacing-sm);
      }

      .header-button {
        height: var(--search-snippet-button-height);
        padding: 0 var(--search-snippet-spacing-lg);
        font-family: var(--search-snippet-font-family);
        font-size: var(--search-snippet-font-size-base);
        font-weight: var(--search-snippet-font-weight-medium);
        color: var(--search-snippet-text-color);
        background: var(--search-snippet-background);
        border: var(--search-snippet-border-width) solid var(--search-snippet-border-color);
        border-radius: var(--search-snippet-border-radius);
        cursor: pointer;
        outline: none;
        transition: var(--search-snippet-transition);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--search-snippet-spacing-sm);
      }

      .header-button:hover {
        background: var(--search-snippet-hover-background);
      }

      .header-button svg {
        width: 16px;
        height: 16px;
      }

      .chat-page-content {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        width: 100%;
      }

      .container {
        border: none;
        box-shadow: none;
        height: 100%;
        width: 100%;
        background: var(--search-snippet-background);
        border-radius: 0;
      }
    `;
  }
  getBaseHTML() {
    const e = this.getProps(), t = this.resolvedTranslations, i = e.hideBranding ? "" : `<div class="powered-by">${T}</div>`;
    return `
      <div class="chat-sidebar">
        <div class="sidebar-header">
          <span class="sidebar-title">${o(t.historyTitle)}</span>
        </div>
        <button class="new-chat-button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5v14M5 12h14"></path>
          </svg>
          ${o(t.newChatButton)}
        </button>
        <div class="chat-list"></div>
        ${i}
      </div>
      <div class="chat-main">
        <div class="chat-page-header">
          <div class="chat-page-header-left">
            <button class="toggle-sidebar-button" title="${o(t.toggleSidebarTitle)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 12h18M3 6h18M3 18h18"></path>
              </svg>
            </button>
            <div class="chat-page-header-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              <span>${o(t.chatTitle)}</span>
            </div>
          </div>
          <div class="chat-page-header-actions">
            <button class="header-button clear-button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              ${o(t.clearChatButton)}
            </button>
          </div>
        </div>
        <div class="chat-page-content">
          <div class="container"></div>
        </div>
      </div>
    `;
  }
  attachEventListeners() {
    const e = this.shadow.querySelector(".clear-button"), t = this.shadow.querySelector(".new-chat-button"), i = this.shadow.querySelector(".toggle-sidebar-button"), a = this.shadow.querySelector(".chat-list");
    this.handleClearClick = () => this.clearCurrentChat(), this.handleNewChatClick = () => this.createNewChat(), this.handleToggleSidebarClick = () => this.toggleSidebar(), this.handleChatListClick = (r) => this.onChatListClick(r), e?.addEventListener("click", this.handleClearClick), t?.addEventListener("click", this.handleNewChatClick), i?.addEventListener("click", this.handleToggleSidebarClick), a?.addEventListener("click", this.handleChatListClick);
  }
  removeEventListeners() {
    const e = this.shadow.querySelector(".clear-button"), t = this.shadow.querySelector(".new-chat-button"), i = this.shadow.querySelector(".toggle-sidebar-button"), a = this.shadow.querySelector(".chat-list"), r = this.shadow.querySelector(".container");
    this.handleClearClick && e?.removeEventListener("click", this.handleClearClick), this.handleNewChatClick && t?.removeEventListener("click", this.handleNewChatClick), this.handleToggleSidebarClick && i?.removeEventListener("click", this.handleToggleSidebarClick), this.handleChatListClick && a?.removeEventListener("click", this.handleChatListClick), this.handleMessageEvent && r && r.removeEventListener("message", this.handleMessageEvent), this.handleClearClick = null, this.handleNewChatClick = null, this.handleToggleSidebarClick = null, this.handleChatListClick = null, this.handleMessageEvent = null;
  }
  setupView() {
    const e = this.shadow.querySelector(".container");
    if (!this.client) {
      if (e) {
        const i = this.resolvedTranslations;
        e.innerHTML = `
          <div style="padding: 16px; color: var(--search-snippet-error-color, #ef4444); font-family: var(--search-snippet-font-family, sans-serif); font-size: var(--search-snippet-font-size-base, 14px);">
            <strong>${o(i.errorPrefix)}</strong> ${o(i.missingApiUrlError)}
          </div>
        `;
      }
      return;
    }
    if (!e) return;
    const t = this.getProps();
    if (this.chatView = new z(e, this.client, t), this.sessions.length === 0)
      this.createNewChat();
    else {
      const i = this.sessions[0];
      this.switchToSession(i.id);
    }
    this.handleMessageEvent = () => {
      this.saveCurrentSession(), this.updateSessionTitle(), this.renderChatList();
    }, e.addEventListener("message", this.handleMessageEvent), this.renderChatList();
  }
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
  // Vernon Watch uses this widget only for one in-memory conversation.
  // Never deserialize the previous widget's data, even on first paint.
  loadSessions() {
    try { localStorage.removeItem(y); } catch { /* storage disabled */ }
  }
  saveSessions() {}
  saveCurrentSession() {
    if (!this.currentSessionId || !this.chatView) return;
    const e = this.sessions.findIndex((t) => t.id === this.currentSessionId);
    e !== -1 && (this.sessions[e].messages = this.chatView.getMessages(), this.sessions[e].updatedAt = Date.now(), this.saveSessions());
  }
  updateSessionTitle() {
    if (!this.currentSessionId) return;
    const e = this.sessions.find((a) => a.id === this.currentSessionId);
    if (!e || e.messages.length === 0 || !(e.titleIsDefault ?? e.title === this.resolvedTranslations.newChatButton)) return;
    const i = e.messages.find((a) => a.role === "user");
    i && (e.title = i.content.slice(0, 50) + (i.content.length > 50 ? "..." : ""), e.titleIsDefault = !1, this.saveSessions());
  }
  createNewChat() {
    this.saveCurrentSession();
    const e = {
      id: this.generateSessionId(),
      title: this.resolvedTranslations.newChatButton,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      titleIsDefault: !0
    };
    this.sessions.unshift(e), this.currentSessionId = e.id, this.saveSessions(), this.chatView?.clearMessages(), this.renderChatList();
  }
  switchToSession(e) {
    if (e === this.currentSessionId) return;
    this.saveCurrentSession();
    const t = this.sessions.find((i) => i.id === e);
    t && this.chatView && (this.currentSessionId = e, this.chatView.setMessages(t.messages), this.renderChatList());
  }
  deleteSession(e) {
    const t = this.sessions.findIndex((i) => i.id === e);
    t !== -1 && (this.sessions.splice(t, 1), this.saveSessions(), e === this.currentSessionId && (this.sessions.length > 0 ? this.switchToSession(this.sessions[0].id) : this.createNewChat()), this.renderChatList());
  }
  clearCurrentChat() {
    if (!this.currentSessionId) return;
    const e = this.sessions.find((t) => t.id === this.currentSessionId);
    e && (e.messages = [], e.title = this.resolvedTranslations.newChatButton, e.titleIsDefault = !0, e.updatedAt = Date.now(), this.saveSessions()), this.chatView?.clearMessages(), this.renderChatList();
  }
  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed, this.shadow.querySelector(".chat-sidebar")?.classList.toggle("collapsed", this.sidebarCollapsed);
  }
  onChatListClick(e) {
    const t = e.target, i = t.closest(".chat-list-item-delete");
    if (i) {
      e.stopPropagation();
      const r = i.getAttribute("data-session-id");
      r && this.deleteSession(r);
      return;
    }
    const a = t.closest(".chat-list-item");
    if (a) {
      const r = a.getAttribute("data-session-id");
      r && this.switchToSession(r);
    }
  }
  renderChatList() {
    const e = this.shadow.querySelector(".chat-list");
    if (!e) return;
    const t = this.resolvedTranslations;
    if (this.sessions.length === 0) {
      e.innerHTML = `<div class="chat-list-empty">${this.escapeHTML(t.noChatsYet)}</div>`;
      return;
    }
    e.innerHTML = this.sessions.map((i) => this.renderChatListItem(i)).join("");
  }
  renderChatListItem(e) {
    const t = e.id === this.currentSessionId, i = this.formatDate(e.updatedAt), a = this.resolvedTranslations.deleteChatTitle;
    return `
      <div class="chat-list-item ${t ? "active" : ""}" data-session-id="${e.id}">
        <div class="chat-list-item-content">
          <div class="chat-list-item-title">${this.escapeHTML(e.title)}</div>
          <div class="chat-list-item-date">${i}</div>
        </div>
        <button class="chat-list-item-delete" data-session-id="${e.id}" title="${this.escapeHTML(a)}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;
  }
  formatDate(e) {
    const t = new Date(e), a = (/* @__PURE__ */ new Date()).getTime() - t.getTime(), r = Math.floor(a / (1e3 * 60 * 60 * 24));
    return r === 0 ? t.toLocaleTimeString(void 0, { hour: "2-digit", minute: "2-digit" }) : r === 1 ? this.resolvedTranslations.yesterday : r < 7 ? t.toLocaleDateString(void 0, { weekday: "long" }) : t.toLocaleDateString(void 0, { month: "short", day: "numeric" });
  }
  escapeHTML(e) {
    const t = document.createElement("div");
    return t.textContent = e, t.innerHTML;
  }
  updateTheme(e) {
    (e === "light" || e === "dark" ? e : null) === null && this.hasAttribute("theme") && this.getAttribute("theme") !== "auto" && this.removeAttribute("theme");
  }
  cleanup() {
    this.removeEventListeners(), this.client && this.client.cancelAllRequests(), this.chatView && this.chatView.destroy();
  }
  // Public API
  clearChat() {
    this.clearCurrentChat();
  }
  async sendMessage(e) {
    this.chatView && (await this.chatView.sendMessage(e), this.saveCurrentSession());
  }
  getMessages() {
    return this.chatView?.getMessages() || [];
  }
  getSessions() {
    return [...this.sessions];
  }
  getCurrentSession() {
    return this.sessions.find((e) => e.id === this.currentSessionId) || null;
  }
}
customElements.get(C) || customElements.define(C, D);
export {
  P as ChatBubbleSnippet,
  D as ChatPageSnippet
};
//# sourceMappingURL=search-snippet.chat.es.js.map
