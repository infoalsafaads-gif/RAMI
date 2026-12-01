"use strict";

(() => {
  const privacyCopy = {
    ar: {
      privacyTitle: "الخصوصية واستخدام البيانات | شركة جمال غانم",
      privacyDescription: "تعرّف على إعدادات المتصفح، واستخدام رسائل المساعد، ومسودات الاستفسار في موقع شركة جمال غانم.",
      privacyNav: "الخصوصية",
      privacyNavLabel: "التنقّل الرئيسي",
      privacyBackHome: "العودة إلى الرئيسية",
      privacyHeading: "الخصوصية واستخدام البيانات",
      privacyIntro: "يوضح هذا البيان ما يحفظه المتصفح، وكيف تُستخدم رسائل المساعد وطلبات التواصل في الموقع.",
      privacyBrowserTitle: "إعدادات المتصفح",
      privacyBrowserCopy: "يحفظ الموقع اختيار اللغة والمظهر الفاتح أو الداكن في التخزين المحلي للمتصفح (localStorage). لا يحفظ نص المحادثة أو مسودة الاستفسار في هذا التخزين. يمكنك إزالة التفضيلات من إعدادات بيانات الموقع في متصفحك.",
      privacyChatTitle: "محادثات المساعد",
      privacyChatCopy: "عند إرسال سؤال، يُرسل النص والسياق المحدود اللازم من المحادثة السابقة إلى ElevenLabs لتوليد الرد. المساعد نصّي؛ لا يطلب الموقع إذن الميكروفون ولا يسجّل صوتك. تبقى المحادثة المعروضة في ذاكرة الصفحة وتُمسح عند اختيار «مسح المحادثة» أو إعادة تحميل الصفحة.",
      privacyRetentionCopy: "قد يحتفظ مزوّد الخدمة ببيانات المحادثة وفق إعدادات الخدمة والشروط المطبقة عليه. مسح المحادثة من الصفحة لا يحذف السجلات الموجودة لدى المزوّد. للاستفسار عن بيانات محادثتك، تواصل مع الشركة عبر المعلومات أدناه.",
      privacyProviderLink: "معلومات الخصوصية لدى ElevenLabs",
      privacyInquiryTitle: "مسودات الاستفسار",
      privacyInquiryCopy: "تُجهّز تفاصيل نموذج الاستفسار محلياً في المتصفح ولا يرسلها الموقع تلقائياً. عند اختيار واتساب أو البريد الإلكتروني، تُنقل المسودة إلى الخدمة التي اخترتها لتراجعها وتتابع الإرسال منها. فتح المسودة لا يؤكد وصول طلبك إلى الشركة.",
      privacyExternalTitle: "الخدمات والروابط الخارجية",
      privacyExternalCopy: "لا يضم هذا الموقع أدوات لتحليل الزيارات أو بكسلات تتبّع إعلانية. عند فتح روابط خارجية، مثل واتساب أو فيسبوك، تسري إعدادات وسياسات الخدمة التي تزورها. معالجة الاتصال بالشبكة لدى خدمة الاستضافة ومزوّدي الخدمات تخضع لإعداداتهم وشروطهم.",
      privacyContactTitle: "تواصل بشأن الخصوصية",
      privacyContactCopy: "للأسئلة حول استخدام بياناتك في هذا الموقع أو محادثات المساعد، تواصل مع شركة جمال غانم.",
    },
    en: {
      privacyTitle: "Privacy and data use | Jamal Ghanem Company",
      privacyDescription: "Learn about browser preferences, assistant messages, and inquiry drafts on the Jamal Ghanem Company website.",
      privacyNav: "Privacy",
      privacyNavLabel: "Main navigation",
      privacyBackHome: "Back to home",
      privacyHeading: "Privacy and data use",
      privacyIntro: "This notice explains what your browser stores and how the website handles assistant messages and inquiries.",
      privacyBrowserTitle: "Browser preferences",
      privacyBrowserCopy: "The website saves your language and light or dark appearance in your browser’s localStorage. It does not save chat text or inquiry drafts in that storage. You can remove these preferences through your browser’s site-data settings.",
      privacyChatTitle: "Assistant conversations",
      privacyChatCopy: "When you send a question, its text and a limited amount of relevant earlier conversation are sent to ElevenLabs to generate a reply. The assistant is text-only: the website does not request microphone permission or record your voice. The displayed conversation stays in page memory and is cleared when you select Clear conversation or reload the page.",
      privacyRetentionCopy: "The service provider may retain conversation data under its service settings and applicable terms. Clearing the conversation on this page does not delete the provider’s records. For questions about your conversation data, contact the company using the details below.",
      privacyProviderLink: "ElevenLabs privacy information",
      privacyInquiryTitle: "Inquiry drafts",
      privacyInquiryCopy: "Inquiry details are prepared locally in your browser and are not submitted automatically by the website. Selecting WhatsApp or email passes the draft to your chosen service so you can review it and continue sending there. Opening a draft does not confirm that the company has received your inquiry.",
      privacyExternalTitle: "External services and links",
      privacyExternalCopy: "This website does not include visitor analytics tools or advertising tracking pixels. When you open external links, such as WhatsApp or Facebook, the destination service’s settings and policies apply. Network connections handled by the hosting service and other providers are subject to their settings and terms.",
      privacyContactTitle: "Privacy questions",
      privacyContactCopy: "Contact Jamal Ghanem Company with questions about data use on this website or assistant conversations.",
    },
    zh: {
      privacyTitle: "隐私与数据使用 | 贾马尔·加奈姆公司",
      privacyDescription: "了解贾马尔·加奈姆公司网站如何处理浏览器偏好、助手消息和咨询草稿。",
      privacyNav: "隐私",
      privacyNavLabel: "主导航",
      privacyBackHome: "返回首页",
      privacyHeading: "隐私与数据使用",
      privacyIntro: "本说明介绍浏览器保存哪些信息，以及网站如何处理助手消息和咨询内容。",
      privacyBrowserTitle: "浏览器偏好",
      privacyBrowserCopy: "网站使用浏览器的 localStorage 保存您选择的语言以及浅色或深色外观，不在其中保存聊天内容或咨询草稿。您可以通过浏览器的网站数据设置删除这些偏好。",
      privacyChatTitle: "助手对话",
      privacyChatCopy: "发送问题时，问题文本以及少量相关的先前对话会发送至 ElevenLabs，用于生成回复。助手仅支持文字，网站不会请求麦克风权限或录制您的声音。显示的对话保存在当前页面的内存中，选择“清除对话”或重新加载页面后会被清除。",
      privacyRetentionCopy: "服务提供商可能根据其服务设置和适用条款保留对话数据。在本页面清除对话不会删除服务提供商保存的记录。如对您的对话数据有疑问，请通过下方联系方式联系公司。",
      privacyProviderLink: "ElevenLabs 隐私信息",
      privacyInquiryTitle: "咨询草稿",
      privacyInquiryCopy: "咨询表单的信息在您的浏览器本地整理，网站不会自动提交。选择 WhatsApp 或电子邮件后，草稿会传递至您选择的服务，供您检查并继续发送。打开草稿不代表公司已收到您的咨询。",
      privacyExternalTitle: "外部服务与链接",
      privacyExternalCopy: "本网站没有访客分析工具或广告追踪像素。打开 WhatsApp、Facebook 等外部链接时，您访问的服务的设置和政策适用。托管服务及其他服务提供商处理的网络连接受其各自设置和条款约束。",
      privacyContactTitle: "隐私问题",
      privacyContactCopy: "如对本网站的数据使用或助手对话有疑问，请联系贾马尔·加奈姆公司。",
    },
  };

  Object.entries(privacyCopy).forEach(([language, strings]) => {
    Object.assign(T[language], strings);
  });
  window.JGSite?.translate();
})();
