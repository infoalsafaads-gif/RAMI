"use strict";

// Browser-free contract tests: visitor data stays local until the visitor
// follows one of the explicit, encoded draft links. No services are contacted.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../experience.js"), "utf8");
const translations = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8").split("(() => {")[0];

function harness({ lang = "ar", query = "", clipboard } = {}) {
  class Element {
    constructor(name = "") {
      this.name = name;
      this.value = "";
      this.hidden = false;
      this.disabled = false;
      this.listeners = new Map();
      this.attributes = new Map();
      this.validityMessage = "";
    }
    addEventListener(type, fn) {
      this.listeners.set(type, [...(this.listeners.get(type) || []), fn]);
    }
    emit(type, extra = {}) {
      const event = { target: this, preventDefault() {}, ...extra };
      return Promise.all((this.listeners.get(type) || []).map(fn => fn(event)));
    }
    setAttribute(key, value) { this.attributes.set(key, value); }
    removeAttribute(key) { this.attributes.delete(key); if (key === "href") this.href = ""; }
    setCustomValidity(value) { this.validityMessage = value; }
    focus() { this.focused = true; }
    select() { this.selected = true; }
    scrollIntoView() {}
  }
  const fields = Object.fromEntries(["name", "phone", "message"].map(key => [key, new Element(key)]));
  const form = new Element();
  form.elements = { namedItem: key => fields[key] || null };
  form.reportValidity = () => Object.values(fields).every(field => !field.validityMessage);
  const submit = new Element();
  submit.disabled = true;
  form.querySelector = () => submit;
  const ids = Object.fromEntries(["inquiryResult", "inquiryStatus", "inquiryDraft", "inquiryWhatsApp", "inquiryEmail", "copyInquiry"].map(id => [id, new Element()]));
  ids.inquiryForm = form;
  ids.inquiryResult.hidden = true;
  const document = new Element();
  document.documentElement = { lang };
  document.title = "Jamal Ghanem";
  document.getElementById = key => ids[key] || null;
  document.querySelector = () => null;
  let translateCalls = 0;
  const opened = [];
  const context = vm.createContext({
    document,
    window: { open(...args) { opened.push(args); }, JGSite: { translate() { translateCalls += 1; } } },
    location: { search: query }, URLSearchParams,
    matchMedia: () => ({ matches: true }),
    navigator: { clipboard: clipboard || { writeText: async () => {} } },
  });
  vm.runInContext(translations, context, { filename: "app.js translations" });
  vm.runInContext(source, context, { filename: "experience.js" });
  function fill(overrides = {}) {
    const values = { name: "رامي غانم", phone: "+972 599 128888", message: "أريد الاستفسار عن توفر كمية من المنتجات.", ...overrides };
    for (const [key, value] of Object.entries(values)) if (fields[key]) fields[key].value = value;
    return values;
  }
  return { context, document, fields, form, ids, submit, fill, opened, translations: () => translateCalls };
}

test("prepares an Arabic draft with lossless URL encoding and a fixed recipient", () => {
  const h = harness();
  const values = h.fill({ name: " أحمد\r\n غانم ", message: "أريد توريد منتجات A&B + هاتلو؟\nالكمية: 100 & 200 صندوق <تفاصيل>." });
  const result = h.context.buildInquiryDraft(values, h.context.T.ar);
  assert.equal(result.valid, true);
  assert.match(result.text, /الاسم: أحمد غانم/);
  assert(result.text.includes(values.message));
  const whatsapp = new URL(result.whatsappUrl);
  assert.equal(whatsapp.origin + whatsapp.pathname, "https://wa.me/972599128888");
  assert.equal(whatsapp.searchParams.get("text"), result.text);
  const email = new URL(result.emailUrl);
  assert.equal(email.pathname, "ramighanem189@gmail.com");
  assert.equal(email.searchParams.get("body"), result.text);
  assert.equal(email.searchParams.get("subject"), result.subject);
  assert.equal([...email.searchParams.keys()].join(","), "subject,body");
});

test("supports every actual page language without a service field", () => {
  const h = harness();
  const messages = { ar: "أريد الاستفسار عن توريد المنتجات", en: "Please provide the available wholesale pack sizes.", zh: "我想咨询产品的批发包装规格和供货情况。" };
  for (const language of ["ar", "en", "zh"]) {
    {
      const draft = h.context.buildInquiryDraft({ name: "Visitor", phone: "", message: messages[language] }, h.context.T[language]);
      assert.equal(draft.valid, true, language);
      assert(draft.text.startsWith(h.context.T[language].inquirySubject));
      assert(draft.text.includes(messages[language]));
      assert(!draft.text.includes("undefined"));
      assert(!draft.text.includes(h.context.T[language].phoneLabel + ":"));
    }
  }
});

test("rejects blank or invisible fields without producing links", () => {
  const h = harness();
  const valid = h.fill();
  for (const [field, value] of [
    ["name", "   \n\t"], ["name", "\u200b\u200c\ufeff"],
    ["message", "             "], ["message", "short    "],
    ["website", "https://spam.invalid/"],
  ]) {
    const result = h.context.buildInquiryDraft({ ...valid, [field]: value }, h.context.T.en);
    assert.equal(result.valid, false, `${field}/${value}`);
    assert(result.errors[field]);
    assert.equal(result.text, undefined);
    assert.equal(result.whatsappUrl, undefined);
    assert.equal(result.emailUrl, undefined);
  }
});

test("accepts the full message boundary and rejects overflow instead of truncating details", () => {
  const h = harness();
  const valid = h.fill({ message: "م".repeat(1200) });
  const boundary = h.context.buildInquiryDraft(valid, h.context.T.ar);
  assert.equal(boundary.valid, true);
  assert(boundary.text.includes(valid.message));
  for (const [field, value] of [["name", "A".repeat(81)], ["phone", "1".repeat(33)], ["message", "م".repeat(1201)]]) {
    const result = h.context.buildInquiryDraft({ ...valid, [field]: value }, h.context.T.ar);
    assert.equal(result.valid, false);
    assert(result.errors[field]);
  }
});

test("enables draft preparation only after binding handlers without a service field", () => {
  const h = harness({ query: "?service=supply" });
  assert.equal(h.submit.disabled, false);
  assert.equal(h.fields.service, undefined);
  assert(h.form.listeners.has("submit"));
  assert.equal(h.ids.inquiryResult.hidden, true);
  const other = harness({ query: "?service=constructor" });
  assert.equal(other.fields.service, undefined);
});

test("editing a prepared inquiry removes stale links and whitespace errors are explained", async () => {
  const h = harness();
  h.fill();
  await h.form.emit("submit");
  assert.equal(h.ids.inquiryResult.hidden, false);
  assert(h.ids.inquiryWhatsApp.href.startsWith("https://wa.me/972599128888?text="));
  h.fields.name.value = "   ";
  await h.form.emit("input", { target: h.fields.name });
  assert.equal(h.ids.inquiryResult.hidden, true);
  assert.equal(h.ids.inquiryDraft.value, "");
  assert.equal(h.ids.inquiryWhatsApp.href, "");
  assert.equal(h.ids.inquiryEmail.href, "");
  await h.form.emit("submit");
  assert.equal(h.fields.name.validityMessage, h.context.T.ar.nameRequired);
  assert.equal(h.ids.inquiryStatus.textContent, h.context.T.ar.nameRequired);
  h.fields.name.value = "رامي";
  await h.form.emit("input", { target: h.fields.name });
  assert.equal(h.fields.name.validityMessage, "");
  await h.form.emit("submit");
  assert.equal(h.ids.inquiryResult.hidden, false);
});

test("language changes invalidate old drafts without overwriting carousel text a second time", async () => {
  const h = harness();
  h.fill();
  await h.form.emit("submit");
  assert.equal(h.translations(), 1);
  h.document.documentElement.lang = "en";
  await h.document.emit("jg:languagechange");
  assert.equal(h.translations(), 1, "app.js already translated before dispatching the event");
  assert.equal(h.ids.inquiryResult.hidden, true);
  assert.equal(h.ids.inquiryStatus.textContent, h.context.T.en.draftChanged);
  await h.form.emit("submit");
  assert(h.ids.inquiryDraft.value.startsWith(h.context.T.en.inquirySubject));
});

test("a delayed clipboard operation cannot announce an invalidated draft as copied", async () => {
  let finishCopy;
  const h = harness({ clipboard: { writeText: () => new Promise(resolve => { finishCopy = resolve; }) } });
  h.fill();
  await h.form.emit("submit");
  const pending = h.ids.copyInquiry.emit("click");
  h.fields.message.value = "Changed details that still need another review.";
  await h.form.emit("input", { target: h.fields.message });
  finishCopy();
  await pending;
  assert.equal(h.ids.inquiryResult.hidden, true);
  assert.equal(h.ids.inquiryStatus.textContent, h.context.T.ar.draftChanged);
  assert.equal(h.ids.copyInquiry.disabled, false);
});

test("unavailable clipboard selects the current draft for a manual copy", async () => {
  const h = harness({ clipboard: { writeText: async () => { throw new Error("Clipboard unavailable"); } } });
  h.fill();
  await h.form.emit("submit");
  await h.ids.copyInquiry.emit("click");
  assert.equal(h.ids.inquiryDraft.selected, true);
  assert.equal(h.ids.inquiryStatus.textContent, h.context.T.ar.copyFallback);
});

test("valid submission opens WhatsApp directly with the complete draft", async () => {
  const h = harness(); h.fill(); await h.form.emit("submit");
  assert.equal(h.opened.length, 1);
  assert.equal(h.opened[0][0], h.ids.inquiryWhatsApp.href);
  assert.equal(new URL(h.opened[0][0]).searchParams.get("text"), h.ids.inquiryDraft.value);
});
