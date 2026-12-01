"use strict";

const INQUIRY_SERVICE_KEYS = Object.freeze({
  import: "v1t", supply: "v2t", hatlo: "v3t", retail: "v4t",
});

// Pure draft preparation: no network, storage, DOM or navigation side effects.
function buildInquiryDraft(fields, strings) {
  const singleLine = (value) => String(value ?? "")
    .replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
  const name = singleLine(fields.name);
  const phone = singleLine(fields.phone);
  const message = String(fields.message ?? "").replace(/\r\n?/g, "\n").trim();
  const service = String(fields.service ?? "");
  const substantiveLength = (value) => [...value.replace(/[\s\p{Cf}]/gu, "")].length;
  const errors = {};
  if (String(fields.website ?? "").trim()) errors.website = "invalidRequest";
  if (!substantiveLength(name)) errors.name = "nameRequired";
  else if (name.length > 80) errors.name = "nameTooLong";
  if (phone.length > 32) errors.phone = "phoneTooLong";
  if (!Object.hasOwn(INQUIRY_SERVICE_KEYS, service)) errors.service = "serviceRequired";
  if (substantiveLength(message) < 10) errors.message = "messageRequired";
  else if (message.length > 1200) errors.message = "messageTooLong";
  if (Object.keys(errors).length) return { valid: false, errors };
  const label = strings[INQUIRY_SERVICE_KEYS[service]];
  const lines = [strings.inquirySubject, "", strings.fieldName + ": " + name,
    strings.fieldService + ": " + label];
  if (phone) lines.push(strings.phoneLabel + ": " + phone);
  lines.push("", strings.fieldMessage + ":", message, "", "https://jamalghanem.co/");
  const text = lines.join("\n");
  const subject = strings.inquirySubject + " — " + label;
  return {
    valid: true,
    errors: {},
    text,
    subject,
    whatsappUrl: "https://wa.me/972599128888?text=" + encodeURIComponent(text),
    emailUrl: "mailto:ramighanem189@gmail.com?subject=" + encodeURIComponent(subject)
      + "&body=" + encodeURIComponent(text),
  };
}

/* Shared page copy, metadata and an explicit visitor-reviewed inquiry draft. */
(() => {
  "use strict";
  if (!window.JGSite || typeof T !== "object") return;
  const copy = {
    ar: {
      signatureTitle: "آفاق أوسع. أعمال أقرب.", signatureCopy: "استيراد وتوريد وعلامات محلية، تحت اسم واحد.",
      servicesEyebrow: "مسارات أعمالنا", serviceDetails: "تفاصيل الخدمة", projectDetails: "اكتشف التفاصيل",
      portfolioPhotoNote: "صور أصلية لرامي ماركت وهاتلو، وصور توضيحية للسناكات.", retailCategory: "التجزئة · رامي ماركت", brandCategory: "علامتنا الغذائية · هاتلو", productCategory: "من تشكيلة هاتلو",
      faqEyebrow: "قبل أن نتحدث", faqTitle: "إجابات تساعدك على البدء.", faqIntro: "معلومات مختصرة عن أعمالنا وطريقة التواصل معنا.",
      faq1Q: "كيف أستفسر عن استيراد منتج؟", faq1A: "أرسل اسم المنتج أو وصفه والكمية المطلوبة ووسيلة التواصل معك. يتابع فريق الشركة التفاصيل والتوفر والتسعير معك مباشرة.",
      faq2Q: "أين تقع فروع رامي ماركت؟", faq2A: "الفرع الأول في دير الغصون، الميدان. والفرع الثاني في دير الغصون، الشارع الرئيسي، مفترق الشعراوية.",
      faq3Q: "هل يمكن الاستفسار عن منتجات هاتلو بالجملة؟", faq3A: "نعم، تواصل مع الشركة لمعرفة المنتجات المتوفرة وأحجام العبوات وتفاصيل التوريد. تُؤكَّد الأسعار والكميات مباشرة مع الفريق.",
      faq4Q: "ما الذي يستطيع المساعد الذكي تقديمه؟", faq4A: "يساعدك في التعرف على الشركة والخدمات والفروع بالعربية والإنجليزية والصينية. لتأكيد الأسعار والتوفر أو تقديم طلب، تواصل مع فريق الشركة.",
      contactEyebrow: "مساحة لفكرتك القادمة", inquiryTitle: "حدّثنا عن طلبك", inquiryIntro: "اختر الخدمة واكتب التفاصيل. جهّز رسالتك، ثم أرسلها بالطريقة التي تناسبك.",
      fieldName: "الاسم", fieldPhone: "رقم التواصل (اختياري)", fieldService: "مجال الاهتمام", selectService: "اختر الخدمة", fieldMessage: "تفاصيل الطلب",
      messagePlaceholder: "المنتج، الكمية التقريبية، وأي تفاصيل تساعدنا على فهم طلبك…", inquiryNote: "تُجهَّز الرسالة داخل متصفحك. لا يُرسل الطلب تلقائياً؛ تراجعه وترسله بنفسك عبر واتساب أو البريد.",
      prepareMessage: "جهّز رسالة الطلب", draftLabel: "نص الطلب الجاهز", openWhatsApp: "فتح واتساب", openEmail: "فتح البريد", copyMessage: "نسخ الرسالة",
      draftReady: "رسالتك جاهزة للمراجعة. اختر واتساب أو البريد لإكمال الإرسال بنفسك.", draftChanged: "تم تعديل التفاصيل. جهّز الرسالة مجدداً لتضمين التغييرات.", copied: "نُسخت الرسالة. يمكنك لصقها في تطبيق المراسلة.", copyFallback: "حُدد نص الرسالة. انسخه من قائمة النسخ في جهازك.",
      inquirySubject: "استفسار من موقع شركة جمال غانم", phoneLabel: "رقم التواصل", privacyLink: "الخصوصية والمساعد", sendMessage: "إرسال", clearChat: "مسح المحادثة", chatPrivacyNote: "تُرسل أسئلتك إلى ElevenLabs لتوليد الرد.", navLabel: "التنقل الرئيسي",
      nameRequired: "يرجى كتابة اسمك.", nameTooLong: "اكتب اسماً لا يزيد على 80 حرفاً.", phoneTooLong: "اكتب رقم تواصل لا يزيد على 32 حرفاً.", serviceRequired: "اختر مجال الاهتمام من القائمة.",
      messageRequired: "اكتب تفاصيل طلبك في 10 أحرف على الأقل، دون احتساب المسافات.", messageTooLong: "اختصر تفاصيل الطلب إلى 1200 حرف أو أقل.", invalidRequest: "تعذّر تجهيز الرسالة. يرجى المحاولة مرة أخرى."
    },
    en: {
      signatureTitle: "Wider horizons. Closer connections.", signatureCopy: "Imports, supply and local brands, brought together by one company.",
      servicesEyebrow: "Our business directions", serviceDetails: "Explore the service", projectDetails: "Explore details",
      portfolioPhotoNote: "Original Rami Market and Hatlo images, with illustrative snack photography.", retailCategory: "Retail · Rami Market", brandCategory: "Our food brand · Hatlo", productCategory: "From the Hatlo range",
      faqEyebrow: "Before we talk", faqTitle: "A good place to start.", faqIntro: "A few answers about our business and how to reach us.",
      faq1Q: "How do I enquire about importing a product?", faq1A: "Share the product name or description, the quantity you need and your contact details. Our team will discuss availability, pricing and the next steps with you directly.",
      faq2Q: "Where are the Rami Market branches?", faq2A: "The first branch is in Al-Maidan, Deir al-Ghusun. The second is on the main street at the Sha’rawiya junction in Deir al-Ghusun.",
      faq3Q: "Can I ask about wholesale Hatlo products?", faq3A: "Yes. Contact the company for current products, pack sizes and supply details. Prices and quantities are confirmed directly with the team.",
      faq4Q: "What can the AI assistant help with?", faq4A: "It can explain the company, services and branches in Arabic, English and Chinese. Contact the company team to confirm pricing, availability or place an order.",
      contactEyebrow: "Your next conversation starts here", inquiryTitle: "Tell us what you need", inquiryIntro: "Choose a service and add your details. Prepare your message, then send it through the channel you prefer.",
      fieldName: "Name", fieldPhone: "Contact number (optional)", fieldService: "Area of interest", selectService: "Choose a service", fieldMessage: "Enquiry details",
      messagePlaceholder: "Product, approximate quantity and any details that help us understand your enquiry…", inquiryNote: "Your draft is prepared in your browser. Nothing is sent automatically; you review and send it yourself through WhatsApp or email.",
      prepareMessage: "Prepare my enquiry", draftLabel: "Prepared enquiry", openWhatsApp: "Open WhatsApp", openEmail: "Open email", copyMessage: "Copy message",
      draftReady: "Your draft is ready to review. Open WhatsApp or email to send it yourself.", draftChanged: "Details have changed. Prepare your message again to include the changes.", copied: "Message copied. You can paste it into your messaging app.", copyFallback: "The message is selected. Use your device’s copy command.",
      inquirySubject: "Enquiry from the Jamal Ghanem website", phoneLabel: "Contact number", privacyLink: "Privacy & assistant", sendMessage: "Send", clearChat: "Clear chat", chatPrivacyNote: "Your questions are sent to ElevenLabs to generate replies.", navLabel: "Main navigation",
      nameRequired: "Please enter your name.", nameTooLong: "Use a name of 80 characters or fewer.", phoneTooLong: "Use a contact number of 32 characters or fewer.", serviceRequired: "Choose an area of interest from the list.",
      messageRequired: "Describe your enquiry using at least 10 characters, excluding spaces.", messageTooLong: "Keep your enquiry to 1,200 characters or fewer.", invalidRequest: "The message could not be prepared. Please try again."
    },
    zh: {
      signatureTitle: "更广阔的视野，更紧密的联系。", signatureCopy: "进口、供应与本地品牌，汇聚于同一家公司。",
      servicesEyebrow: "我们的业务方向", serviceDetails: "了解服务", projectDetails: "查看详情",
      portfolioPhotoNote: "拉米超市和 Hatlo 的原始图片，以及零食示意照片。", retailCategory: "零售 · 拉米超市", brandCategory: "我们的食品品牌 · Hatlo", productCategory: "Hatlo 产品系列",
      faqEyebrow: "交流之前", faqTitle: "从这里开始了解。", faqIntro: "关于公司业务和联系方式的简要解答。",
      faq1Q: "如何咨询产品进口？", faq1A: "请提供产品名称或描述、所需数量和联系方式。公司团队将直接与您确认供货、价格和后续细节。",
      faq2Q: "拉米超市分店在哪里？", faq2A: "第一分店位于代尔古松中心广场（Al-Maidan）。第二分店位于代尔古松主街的沙拉维亚路口。",
      faq3Q: "可以咨询 Hatlo 产品批发吗？", faq3A: "可以。请联系公司了解当前产品、包装规格和供应详情。价格与数量由团队直接确认。",
      faq4Q: "AI 助手可以提供哪些帮助？", faq4A: "您可以用阿拉伯语、英语或中文了解公司、服务和分店。价格、供货情况和订单请直接向公司团队确认。",
      contactEyebrow: "从一次交流开始", inquiryTitle: "告诉我们您的需求", inquiryIntro: "选择服务并填写详情。生成消息后，使用您选择的方式发送。",
      fieldName: "姓名", fieldPhone: "联系电话（选填）", fieldService: "感兴趣的业务", selectService: "选择服务", fieldMessage: "咨询详情",
      messagePlaceholder: "产品、预计数量，以及有助于我们了解需求的其他信息…", inquiryNote: "草稿在您的浏览器内生成，不会自动发送。请检查后自行通过 WhatsApp 或电子邮件发送。",
      prepareMessage: "生成咨询消息", draftLabel: "咨询消息草稿", openWhatsApp: "打开 WhatsApp", openEmail: "打开邮件", copyMessage: "复制消息",
      draftReady: "草稿已生成，请检查后打开 WhatsApp 或电子邮件自行发送。", draftChanged: "内容已修改，请重新生成消息。", copied: "消息已复制，可以粘贴至聊天应用。", copyFallback: "消息已选中，请使用设备的复制功能。",
      inquirySubject: "来自贾马尔·加奈姆公司网站的咨询", phoneLabel: "联系电话", privacyLink: "隐私与助手", sendMessage: "发送", clearChat: "清除对话", chatPrivacyNote: "您的问题会发送至 ElevenLabs 以生成回复。", navLabel: "主导航",
      nameRequired: "请输入您的姓名。", nameTooLong: "姓名不得超过 80 个字符。", phoneTooLong: "联系电话不得超过 32 个字符。", serviceRequired: "请从列表中选择感兴趣的业务。",
      messageRequired: "请填写至少 10 个字符的咨询详情（不含空格）。", messageTooLong: "咨询详情不得超过 1200 个字符。", invalidRequest: "无法生成消息，请重试。"
    }
  };
  for (const language of Object.keys(copy)) Object.assign(T[language], copy[language]);
  const language = () => document.documentElement.lang;
  const strings = () => T[language()] || T.ar;
  const form = document.getElementById("inquiryForm");
  const result = document.getElementById("inquiryResult");
  const status = document.getElementById("inquiryStatus");
  const draft = document.getElementById("inquiryDraft");
  const whatsappLink = document.getElementById("inquiryWhatsApp");
  const emailLink = document.getElementById("inquiryEmail");
  const copyButton = document.getElementById("copyInquiry");
  const controls = form ? Object.fromEntries(["name", "phone", "service", "message", "website"]
    .map((key) => [key, form.elements.namedItem(key)])) : {};
  let stateKey = "";
  let draftVersion = 0;
  let validationErrors = {};
  function setStatus(key) {
    stateKey = key;
    if (status) status.textContent = strings()[key] || "";
  }
  function invalidateDraft(announce = true) {
    draftVersion += 1;
    const wasVisible = result && !result.hidden;
    if (result) result.hidden = true;
    if (draft) draft.value = "";
    whatsappLink?.removeAttribute("href");
    emailLink?.removeAttribute("href");
    if (wasVisible && announce) setStatus("draftChanged");
  }
  function applyValidation() {
    for (const [key, control] of Object.entries(controls)) {
      if (!control || typeof control.setCustomValidity !== "function") continue;
      const error = validationErrors[key];
      control.setCustomValidity(error ? strings()[error] : "");
      if (error) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
  }
  function localize(translate = false) {
    // app.js already translates before its language-change event. Repeating it
    // here would overwrite the active carousel's localized heading and action.
    if (translate) window.JGSite.translate();
    document.getElementById("navigation")?.setAttribute("aria-label", strings().navLabel);
    const description = document.querySelector('meta[name="description"]')?.content || "";
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      const element = document.querySelector(selector);
      if (element) element.content = document.title;
    }
    for (const selector of ['meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      const element = document.querySelector(selector);
      if (element) element.content = description;
    }
    const locale = document.querySelector('meta[property="og:locale"]');
    if (locale) locale.content = { ar: "ar_PS", en: "en_US", zh: "zh_CN" }[language()] || "ar_PS";
    applyValidation();
    if (stateKey) setStatus(stateKey);
  }
  document.addEventListener("jg:languagechange", () => { invalidateDraft(); localize(); });
  localize(true);

  if (!form || !result || !draft || !whatsappLink || !emailLink || !copyButton
    || !controls.name || !controls.phone || !controls.service || !controls.message) return;
  const service = new URLSearchParams(location.search).get("service");
  if (Object.hasOwn(INQUIRY_SERVICE_KEYS, service)) controls.service.value = service;
  function onEdit(event) {
    invalidateDraft();
    const field = event.target.name;
    if (Object.hasOwn(validationErrors, field)) {
      delete validationErrors[field];
      applyValidation();
      if (stateKey !== "draftChanged") setStatus("");
    }
  }
  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);
  form.addEventListener("reset", () => {
    invalidateDraft(false);
    validationErrors = {};
    applyValidation();
    setStatus("");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    invalidateDraft(false);
    const prepared = buildInquiryDraft(Object.fromEntries(
      Object.entries(controls).map(([key, control]) => [key, control?.value || ""]),
    ), strings());
    validationErrors = prepared.errors;
    applyValidation();
    if (!prepared.valid) {
      const [firstField, firstError] = Object.entries(prepared.errors)[0];
      setStatus(firstError);
      if (firstField !== "website") {
        form.reportValidity();
        controls[firstField]?.focus();
      }
      return;
    }
    if (!form.reportValidity()) return;
    draft.value = prepared.text;
    draft.lang = language();
    whatsappLink.href = prepared.whatsappUrl;
    emailLink.href = prepared.emailUrl;
    result.hidden = false;
    setStatus("draftReady");
    draft.focus({ preventScroll: true });
    result.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  copyButton.addEventListener("click", async () => {
    if (!draft.value || result.hidden) return;
    const version = draftVersion;
    const text = draft.value;
    copyButton.disabled = true;
    try {
      await navigator.clipboard.writeText(text);
      if (version === draftVersion && !result.hidden) setStatus("copied");
    } catch {
      if (version === draftVersion && !result.hidden) {
        draft.focus();
        draft.select();
        setStatus("copyFallback");
      }
    } finally {
      copyButton.disabled = false;
    }
  });
  // The source button stays disabled when scripting is unavailable, preventing
  // the browser's default GET form submission from exposing enquiry details.
  const prepareButton = form.querySelector('[type="submit"]');
  if (prepareButton) prepareButton.disabled = false;
})();
