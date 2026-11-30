"use strict";
function intent(s) {
  const q = String(s)
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064b-\u065f\u0670ـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .trim();
  if (
    /سعر|اسعار|تكلف|دوام|ساعات|مفتوح|وظيف|توظيف|مخزون|متوفر|توفر|توصيل|دفع|price|cost|hours|open now|stock|availab|job|career|deliver|payment|价格|营业|库存|招聘/.test(
      q,
    )
  )
    return "unknown";
  if (/واتس|whatsapp/.test(q)) return "whatsapp";
  if (/ايميل|بريد|email|邮箱/.test(q)) return "email";
  if (/رقم|تلفون|هاتف|اتصل|phone|call|电话/.test(q)) return "phone";
  if (
    /فرع.{0,15}(ثاني|تاني|2)|رامي.{0,15}2|مفترق|second branch|branch 2|rami.{0,8}2|第二/.test(
      q,
    )
  )
    return "branch2";
  if (
    /فرع.{0,15}(اول|1)|رامي.{0,15}1|الميدان|first branch|branch 1|rami.{0,8}1|第一/.test(
      q,
    )
  )
    return "branch1";
  if (
    /فرع|فروع|رامي|عنوان|موقعكم|وينكم|branch|rami|location|address|where are you|分店|地址/.test(
      q,
    )
  )
    return "branches";
  if (
    /هاتلو|هتلو|شيبس|شبس|سناكات|دوار الشمس|بزر|بذور|hatlo|chips|snack|sunflower|薯片|零食/.test(
      q,
    )
  )
    return "hatlo";
  if (
    /جمله|تاجر|تجار|توريد|توزيع|موزع|wholesale|supply|supplier|distribut|批发|供应/.test(
      q,
    )
  )
    return "supply";
  if (/صين|استيراد|استورد|import|china|中国|进口/.test(q)) return "import";
  if (/مدير|اداره|manager|管理/.test(q)) return "manager";
  if (/تواصل|راسل|فيس|contact|facebook|联系/.test(q)) return "contact";
  if (
    /مشاريع|اعمال|خدمات|شركه|مين انت|شو بتعمل|company|about|project|business|service|公司|业务/.test(
      q,
    )
  )
    return "about";
  if (/مرحبا|اهلا|هلا|سلام|صباح الخير|hello|^hi$|你好/.test(q)) return "greet";
  return "unknown";
}

(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    root = document.documentElement,
    hero = $(".hero"),
    safeGet = (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    safeSet = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
    lang = () => (["ar", "en", "zh"].includes(root.lang) ? root.lang : "ar");
  const ui = {
    ar: {
      assistant: "المساعد الذكي",
      status: "عربي · English · 中文",
      working: "عم بحضّر الرد…",
      limited: "المعلومات الأساسية متاحة",
      fallbackMessage:
        "تعذّر الاتصال بالمساعد الذكي. هذا رد من معلومات الموقع المتاحة.",
      privacy: "تُرسل رسائلك إلى ElevenLabs لتوليد الرد.",
      placeholder: "اكتب سؤالك هنا…",
      welcome:
        "أهلاً! اسألني عن جمال غانم أو اكتب سؤالاً آخر بالعربي أو الإنجليزي أو الصيني.",
      suggest: [
        "كيف أستورد من الصين؟",
        "وين فروع رامي ماركت؟",
        "ما هي منتجات هاتلو؟",
        "كيف أتواصل معكم؟",
      ],
      all: "الكل",
      retail: "التجزئة",
      food: "المنتجات الغذائية",
      call: "اتصل بنا",
      email: "البريد الإلكتروني",
      day: "الوضع النهاري",
      night: "الوضع الليلي",
      slides: [
        [
          "أعمالنا · رامي ماركت",
          "رامي ماركت في دير الغصون",
          "فرعان في دير الغصون لخدمة المنطقة.",
        ],
        [
          "علامتنا التجارية · هاتلو",
          "طعم من عالم تاني",
          "شيبس بنكهات متعددة وحب دوار الشمس.",
        ],
      ],
    },
    en: {
      assistant: "AI assistant",
      status: "العربية · English · 中文",
      working: "Preparing a reply…",
      limited: "Basic information available",
      fallbackMessage:
        "The AI assistant is unavailable. This reply uses information from the website.",
      privacy: "Your messages are sent to ElevenLabs to generate a reply.",
      placeholder: "Ask a question…",
      welcome:
        "Hi! Ask me about Jamal Ghanem or ask another question in Arabic, English, or Chinese.",
      suggest: [
        "How do I import from China?",
        "Where are Rami Market branches?",
        "What are Hatlo products?",
        "How do I contact you?",
      ],
      all: "All",
      retail: "Retail",
      food: "Food products",
      call: "Call us",
      email: "Email",
      day: "Light mode",
      night: "Dark mode",
      slides: [
        [
          "Our business · Rami Market",
          "Rami Market in Deir al-Ghusun",
          "Two stores in Deir al-Ghusun serving the local area.",
        ],
        [
          "Our brand · Hatlo",
          "A taste from another world",
          "Flavored chips and sunflower seeds.",
        ],
      ],
    },
    zh: {
      assistant: "AI 助手",
      status: "العربية · English · 中文",
      working: "正在准备回复…",
      limited: "可查询基本信息",
      fallbackMessage: "AI 助手暂时无法连接，以下回复来自网站提供的信息。",
      privacy: "您的消息会发送至 ElevenLabs 以生成回复。",
      placeholder: "请输入问题…",
      welcome:
        "您好！您可以用中文、阿拉伯语或英语询问贾马尔·加奈姆公司的情况，也可以提出其他问题。",
      suggest: [
        "如何从中国进口？",
        "拉米超市分店在哪里？",
        "Hatlo 有什么产品？",
        "如何联系公司？",
      ],
      all: "全部",
      retail: "零售",
      food: "食品",
      call: "电话",
      email: "电子邮件",
      day: "浅色模式",
      night: "深色模式",
      slides: [
        ["我们的业务 · 拉米超市", "代尔古松的拉米超市", "代尔古松的两家门店。"],
        [
          "我们的品牌 · Hatlo",
          "来自另一个世界的味道",
          "多种口味薯片和葵花籽。",
        ],
      ],
    },
  };
  const phone = "+972 59-912-8888",
    mail = "ramighanem189@gmail.com",
    contact = () => phone + " | " + mail;
  function questionLanguage(question, fallback = lang()) {
    if (/بالصيني|用中文|(?:reply|answer|respond) in Chinese/i.test(question))
      return "zh";
    if (
      /بالإنجليزي|بالانجليزي|用英语|(?:reply|answer|respond) in English/i.test(
        question,
      )
    )
      return "en";
    if (/بالعربي|用阿拉伯语|(?:reply|answer|respond) in Arabic/i.test(question))
      return "ar";
    if (/\p{Script=Han}/u.test(question)) return "zh";
    if (/\p{Script=Arabic}/u.test(question)) return "ar";
    if (/[a-z]/i.test(question)) return "en";
    return fallback;
  }

  function answer(q, l = questionLanguage(q)) {
    const k = intent(q),
      t = T[l];
    const unknown = {
      ar: "ما عندي معلومات مؤكدة عن هذا السؤال. للتأكد تواصل مباشرة مع الشركة: ",
      en: "I do not have verified information on that question. Please contact the company: ",
      zh: "暂无该问题的可靠信息，请直接联系公司：",
    };
    const prefix = {
      ar: "للاستفسار والتفاصيل: ",
      en: "For details: ",
      zh: "详情请联系：",
    };
    const answers = {
      about: t.aP,
      import: t.v1p + " " + prefix[l] + contact(),
      supply: t.v2p + " " + prefix[l] + contact(),
      hatlo: t.v3p,
      branches: t.b1 + ": " + t.b1p + "\n" + t.b2 + ": " + t.b2p,
      branch1: t.b1 + ": " + t.b1p,
      branch2: t.b2 + ": " + t.b2p,
      manager: t.mgr,
      phone: phone,
      email: mail,
      contact: contact(),
      greet: ui[l].welcome,
      whatsapp: unknown[l] + contact(),
      unknown: unknown[l] + contact(),
    };
    return answers[k] || answers.unknown;
  }
  let theme = safeGet("jg-theme") === "dark" ? "dark" : "light";
  const themeBtn = $("#themeToggle");
  function setTheme(v) {
    theme = v;
    root.dataset.theme = v;
    safeSet("jg-theme", v);
    themeBtn.textContent = v === "dark" ? "☀" : "☾";
    themeBtn.title = ui[lang()][v === "dark" ? "day" : "night"];
    themeBtn.setAttribute("aria-label", themeBtn.title);
    themeBtn.setAttribute("aria-pressed", String(v === "dark"));
  }
  themeBtn.addEventListener("click", () =>
    setTheme(theme === "dark" ? "light" : "dark"),
  );
  setTheme(theme);
  const slides = [
    { target: "#services", label: "exploreServices" },
    { target: "#business", label: "viewBranches", photo: $(".p1 img").src },
    { target: "#projects", label: "viewProducts", photo: $(".p2 img").src },
  ];
  const controls = $$(".slide-controls button[data-slide]");
  const slideAction = $("#slideAction");
  const alternatePhoto = $(".hero-alt");
  const pauseButton = $("#pauseSlide");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const labels = {
    ar: {
      prev: "الشريحة السابقة",
      next: "الشريحة التالية",
      slide: "الشريحة",
      play: "تشغيل العرض",
      pause: "إيقاف العرض مؤقتاً",
      menu: "القائمة",
      close: "إغلاق",
      ask: "اسأل مساعد الشركة",
      send: "إرسال",
      filters: "فئات المشاريع",
      more: "عرض صورة",
    },
    en: {
      prev: "Previous slide",
      next: "Next slide",
      slide: "Slide",
      play: "Play slideshow",
      pause: "Pause slideshow",
      menu: "Menu",
      close: "Close",
      ask: "Ask the company assistant",
      send: "Send",
      filters: "Project categories",
      more: "View image of",
    },
    zh: {
      prev: "上一张",
      next: "下一张",
      slide: "幻灯片",
      play: "播放幻灯片",
      pause: "暂停幻灯片",
      menu: "菜单",
      close: "关闭",
      ask: "向公司助手提问",
      send: "发送",
      filters: "项目类别",
      more: "查看图片",
    },
  };
  let slide = 0;
  let paused = motion.matches;

  function show(number) {
    slide = (number + slides.length) % slides.length;
    const { target, label, photo } = slides[slide];
    const language = lang();
    const strings = T[language];
    const [kicker, heading, description] =
      slide === 0
        ? [strings.kick, strings.h1, strings.hsub]
        : ui[language].slides[slide - 1];
    hero.dataset.slide = String(slide);
    hero.querySelector(".k").textContent = kicker;
    hero.querySelector("h1").textContent = heading;
    hero.querySelector(".hc p").textContent = description;
    slideAction.href = target;
    slideAction.textContent = strings[label];
    if (photo) alternatePhoto.style.backgroundImage = 'url("' + photo + '")';
    $("#slideNum").textContent = String(slide + 1).padStart(2, "0");
    controls.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(index === slide));
    });
  }

  function updatePause() {
    pauseButton.textContent = paused ? "▶" : "Ⅱ";
    pauseButton.setAttribute(
      "aria-label",
      labels[lang()][paused ? "play" : "pause"],
    );
  }

  $("#prevSlide").addEventListener("click", () => show(slide - 1));
  $("#nextSlide").addEventListener("click", () => show(slide + 1));
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    updatePause();
  });
  controls.forEach((button, index) =>
    button.addEventListener("click", () => show(index)),
  );
  motion.addEventListener("change", (event) => {
    if (event.matches) paused = true;
    updatePause();
  });
  setInterval(() => {
    if (
      !paused &&
      !document.hidden &&
      !hero.matches(":hover") &&
      !hero.contains(document.activeElement)
    ) {
      show(slide + 1);
    }
  }, 10000);

  const filters = $$("[data-filter]");
  const projects = $$(".pj .pi");
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filters.forEach((option) =>
        option.setAttribute("aria-pressed", String(option === button)),
      );
      projects.forEach((project) => {
        project.hidden =
          filter !== "all" && project.dataset.category !== filter;
      });
    });
  });

  const panel = $("#chatPanel"),
    toggle = $("#chatToggle"),
    log = $("#chatMessages"),
    input = $("#chatInput"),
    suggest = $("#chatSuggestions"),
    submit = $("#chatForm button"),
    chatStatus = $("#chatStatus");
  const agent = createCompanyChat("agent_1801m8p9by4pfhxbf1m22p6g3as8");
  let sending = false;
  let lastLanguage;
  let status = "status";

  function setStatus(next) {
    status = next;
    chatStatus.textContent = ui[lang()][status];
  }

  function setSending(active) {
    sending = active;
    submit.disabled = active;
    suggest.querySelectorAll("button").forEach((button) => {
      button.disabled = active;
    });
  }
  function append(text, who) {
    const d = document.createElement("div");
    d.className = "chat-bubble " + who;
    d.dir = "auto";
    d.textContent = text;
    log.append(d);
    log.scrollTop = log.scrollHeight;
  }
  async function send(question) {
    const q = question.trim();
    if (!q || sending) return;
    append(q, "user");
    input.value = "";
    setSending(true);
    setStatus("working");
    const language = questionLanguage(q, lastLanguage || lang());
    lastLanguage = language;
    try {
      append(await agent.ask(q, language), "bot");
      setStatus("status");
    } catch {
      const copy = ui[language];
      append(copy.fallbackMessage + "\n\n" + answer(q, language), "bot");
      setStatus("limited");
    } finally {
      setSending(false);
    }
  }
  function open(v) {
    panel.hidden = !v;
    toggle.setAttribute("aria-expanded", String(v));
    if (v) {
      if (!log.children.length) append(ui[lang()].welcome, "bot");
      input.focus();
    } else toggle.focus();
  }
  toggle.onclick = () => open(panel.hidden);
  $("#chatClose").onclick = () => open(false);
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") open(false);
  });
  function localize() {
    const u = ui[lang()];
    $$("[data-x]").forEach(
      (el) => (el.textContent = u[el.dataset.x] || el.textContent),
    );
    setStatus(status);
    input.placeholder = u.placeholder;
    suggest.replaceChildren();
    u.suggest.forEach((q) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.disabled = sending;
      b.onclick = () => send(q);
      suggest.append(b);
    });
    const l = labels[lang()];
    $("#prevSlide").setAttribute("aria-label", l.prev);
    $("#nextSlide").setAttribute("aria-label", l.next);
    controls.forEach((button, index) =>
      button.setAttribute("aria-label", l.slide + " " + (index + 1)),
    );
    $("#menu").setAttribute("aria-label", l.menu);
    $("#closeGallery").setAttribute("aria-label", l.close);
    $("#chatClose").setAttribute("aria-label", l.close);
    $("#chatForm button").setAttribute("aria-label", l.send);
    $(".project-filters").setAttribute("aria-label", l.filters);
    panel.setAttribute("aria-label", u.assistant);
    input.setAttribute("aria-label", l.ask);
    projects.forEach((project) => {
      const caption = project.querySelector("figcaption").textContent;
      project
        .querySelector("button")
        .setAttribute("aria-label", l.more + " " + caption);
    });
    setTheme(theme);
    show(slide);
    updatePause();
  }
  localize();
  $$(".lang button").forEach((b) => b.addEventListener("click", localize));
  window.JGAssistant = { answer, intent };
})();
