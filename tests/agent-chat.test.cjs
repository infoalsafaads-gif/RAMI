"use strict";

// Transport contract tests use a fake socket and clock. They do not contact
// ElevenLabs and do not claim that a deployed provider session is available.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../agent-chat.js"), "utf8");

function harness() {
  const sockets = [];
  const timers = new Map();
  const events = new Map();
  let now = 0;
  let timerId = 0;
  class Socket {
    static OPEN = 1;
    static CLOSING = 2;
    constructor(url) {
      this.url = String(url);
      this.readyState = 0;
      this.listeners = new Map();
      this.sent = [];
      sockets.push(this);
    }
    addEventListener(type, fn) {
      this.listeners.set(type, [...(this.listeners.get(type) || []), fn]);
    }
    emit(type, value = {}) {
      for (const fn of this.listeners.get(type) || []) fn(value);
    }
    open() {
      this.readyState = 1;
      this.emit("open");
    }
    receive(message) {
      this.emit("message", { data: JSON.stringify(message) });
    }
    send(data) {
      assert.equal(this.readyState, 1, "must send only through an open socket");
      this.sent.push(JSON.parse(data));
    }
    close() {
      this.readyState = 3;
      this.emit("close");
    }
  }
  const context = vm.createContext({
    URL, WebSocket: Socket,
    setTimeout(fn, delay) {
      const id = ++timerId;
      timers.set(id, { fn, at: now + delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    window: {
      addEventListener(type, fn) {
        events.set(type, [...(events.get(type) || []), fn]);
      },
    },
  });
  vm.runInContext(source, context, { filename: "agent-chat.js" });
  const client = context.createCompanyChat("agent_test_public_id");
  function advance(milliseconds) {
    const until = now + milliseconds;
    for (;;) {
      const due = [...timers.entries()].filter(([, item]) => item.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      const [id, item] = due;
      timers.delete(id);
      now = item.at;
      item.fn();
    }
    now = until;
  }
  function ready(socket = sockets.at(-1)) {
    socket.open();
    socket.receive({ type: "conversation_initiation_metadata" });
    return socket;
  }
  function reply(socket, text) {
    socket.receive({ type: "agent_response", agent_response_event: { agent_response: text, response_type: "text" } });
  }
  return { client, sockets, timers, ready, reply, advance, emitPagehide() { for (const fn of events.get("pagehide") || []) fn(); } };
}

test("opens only after explicit input and uses a text-only language session", async () => {
  const h = harness();
  assert.equal(h.sockets.length, 0);
  const pending = h.client.ask("  أين فروعكم؟  ", "ar");
  assert.equal(h.sockets.length, 1);
  const socket = h.ready();
  assert.equal(new URL(socket.url).searchParams.get("agent_id"), "agent_test_public_id");
  assert.deepEqual(socket.sent[0].conversation_config_override, { agent: { language: "ar" }, conversation: { text_only: true } });
  assert.deepEqual(socket.sent[1], { type: "user_message", text: "أين فروعكم؟" });
  h.reply(socket, "  دير الغصون  ");
  assert.equal(await pending, "دير الغصون");
});

test("rejects invalid and oversized input before opening a connection", async () => {
  const h = harness();
  for (const input of [null, undefined, {}, [], 0, "", "   ", "x".repeat(1201)]) {
    await assert.rejects(h.client.ask(input, "en"), { code: "CHAT_INPUT" });
  }
  assert.equal(h.sockets.length, 0);
});

test("whitelists the language and accepts a question at the size boundary", async () => {
  const h = harness();
  const pending = h.client.ask("x".repeat(1200), "__proto__");
  const socket = h.ready();
  assert.equal(socket.sent[0].conversation_config_override.agent.language, "ar");
  h.reply(socket, "Reply");
  assert.equal(await pending, "Reply");
});

test("sends a question once even if metadata is repeated", async () => {
  const h = harness();
  const pending = h.client.ask("Products?", "en");
  const socket = h.ready();
  socket.receive({ type: "conversation_initiation_metadata" });
  socket.receive({ type: "conversation_initiation_metadata" });
  assert.equal(socket.sent.filter(x => x.type === "user_message").length, 1);
  h.reply(socket, "Hatlo");
  await pending;
});

test("ignores malformed frames and responds to a valid provider heartbeat", async () => {
  const h = harness();
  const pending = h.client.ask("Hello", "en");
  const socket = h.ready();
  socket.emit("message", { data: "not json" });
  socket.emit("message", { data: new Uint8Array([1, 2]) });
  socket.receive(null);
  socket.receive({ type: "ping" });
  socket.receive({ type: "ping", ping_event: { event_id: {} } });
  assert.equal(socket.sent.filter(x => x.type === "pong").length, 0);
  socket.receive({ type: "ping", ping_event: { event_id: 42 } });
  assert.deepEqual(socket.sent.at(-1), { type: "pong", event_id: 42 });
  h.reply(socket, "Welcome");
  assert.equal(await pending, "Welcome");
});

test("ignores premature, empty and non-text agent replies", async () => {
  const h = harness();
  const pending = h.client.ask("Hello", "en");
  const socket = h.sockets[0];
  socket.open();
  h.reply(socket, "Premature greeting");
  socket.receive({ type: "conversation_initiation_metadata" });
  h.reply(socket, 42);
  h.reply(socket, "   ");
  socket.receive({ type: "agent_response", agent_response_event: { agent_response: "Audio", response_type: "audio" } });
  h.reply(socket, "Actual answer");
  assert.equal(await pending, "Actual answer");
});

test("rejects overlapping sends while preserving the original request", async () => {
  const h = harness();
  const first = h.client.ask("First", "en");
  await assert.rejects(h.client.ask("Second", "en"), { code: "CHAT_BUSY" });
  assert.equal(h.sockets.length, 1);
  const socket = h.ready();
  h.reply(socket, "First reply");
  assert.equal(await first, "First reply");
});

test("reuses a ready connection and clears its reply timeout", async () => {
  const h = harness();
  const first = h.client.ask("First", "en");
  const socket = h.ready();
  h.reply(socket, "One");
  await first;
  h.advance(26000);
  const second = h.client.ask("Second", "en");
  assert.equal(h.sockets.length, 1);
  assert.deepEqual(socket.sent.at(-1), { type: "user_message", text: "Second" });
  h.reply(socket, "Two");
  assert.equal(await second, "Two");
});

test("changes the provider language, carries bounded context and ignores stale sockets", async () => {
  const h = harness();
  for (let index = 0; index < 6; index += 1) {
    const pending = h.client.ask(`Question ${index}`, "en");
    const socket = index === 0 ? h.ready() : h.sockets[0];
    h.reply(socket, `Answer ${index}`);
    await pending;
  }
  const previous = h.sockets[0];
  const pending = h.client.ask("中文", "zh");
  assert.equal(previous.readyState, 3);
  previous.emit("message", { data: JSON.stringify({ type: "client_error" }) });
  h.reply(previous, "Stale answer");
  const next = h.ready();
  assert.equal(next.sent[0].conversation_config_override.agent.language, "zh");
  const context = next.sent.find(x => x.type === "contextual_update").text;
  assert.ok(context.includes("Question 2"));
  assert.ok(context.includes("Question 5"));
  assert.ok(!context.includes("Question 0"));
  h.reply(next, "中文回复");
  assert.equal(await pending, "中文回复");
});

test("explicit close rejects the pending request and permits a fresh session", async () => {
  const h = harness();
  const pending = h.client.ask("Pending", "ar");
  const rejected = assert.rejects(pending, { code: "CHAT_CLOSED" });
  h.client.close();
  await rejected;
  assert.equal(h.sockets[0].readyState, 3);
  const next = h.client.ask("Again", "ar");
  const socket = h.ready();
  h.reply(socket, "Connected");
  assert.equal(await next, "Connected");
});

test("provider errors and connection loss settle requests predictably", async () => {
  for (const type of ["client_error", "queue_status", "error", "close"]) {
    const h = harness();
    const pending = h.client.ask("Hello", "en");
    const socket = h.ready();
    const code = ["error", "close"].includes(type) ? "CHAT_CONNECTION" : "CHAT_UNAVAILABLE";
    const rejected = assert.rejects(pending, { code });
    if (type === "queue_status") socket.receive({ type, queue_status_event: { status: "timed_out" } });
    else if (type === "client_error") socket.receive({ type });
    else socket.emit(type);
    await rejected;
  }
});

test("a timed-out reply closes its connection instead of hanging", async () => {
  const h = harness();
  const pending = h.client.ask("Hello", "en");
  const socket = h.ready();
  const rejected = assert.rejects(pending, { code: "CHAT_TIMEOUT" });
  h.advance(25000);
  await rejected;
  assert.equal(socket.readyState, 3);
});

test("idle sessions close and page navigation clears transcript context", async () => {
  const h = harness();
  const first = h.client.ask("Sensitive question", "en");
  const socket = h.ready();
  h.reply(socket, "Sensitive reply");
  await first;
  h.advance(120000);
  assert.equal(socket.readyState, 3);
  h.emitPagehide();
  const second = h.client.ask("Fresh question", "en");
  const fresh = h.ready();
  assert.ok(!fresh.sent.some(x => x.type === "contextual_update"));
  h.reply(fresh, "Fresh reply");
  await second;
});

test("page navigation cancels an in-flight request", async () => {
  const h = harness();
  const pending = h.client.ask("Pending", "ar");
  const rejected = assert.rejects(pending, { code: "CHAT_CLOSED" });
  h.emitPagehide();
  await rejected;
  assert.equal(h.sockets[0].readyState, 3);
});

test("explicit reset forgets previous context", async () => {
  const h = harness();
  const first = h.client.ask("Remember this", "en");
  const socket = h.ready();
  h.reply(socket, "Acknowledged");
  await first;
  h.client.reset();
  const next = h.client.ask("New session", "ar");
  const fresh = h.ready();
  assert.ok(!fresh.sent.some(x => x.type === "contextual_update"));
  h.reply(fresh, "مرحباً");
  assert.equal(await next, "مرحباً");
});
