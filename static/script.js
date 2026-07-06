const STRINGS = {
  en: {
    dir: "ltr",
    title_html: "Hybrid AI Router",
    brandName: "Hybrid Router",
    title: "Hybrid AI routing agent",
    subtitle: "Ask a coding question. Watch it get routed to the cheapest model that can actually handle it.",
    localCaption: "Local model — simple, cheap, fast",
    remoteCaption: "Gemma 4 (remote) — complex reasoning",
    placeholder: "e.g. Fix the missing semicolon in this function",
    askBtn: "Ask",
    answerLabel: "Answer",
    statsTitle: "Session stats",
    resetBtn: "Reset",
    statLocal: "Local calls",
    statRemote: "Remote calls",
    statCost: "Actual cost",
    statSavings: "Savings vs all-remote",
    barBaseline: "If everything went remote",
    barActual: "With the router",
    footNote: "Built for the AMD AI Developer Hackathon — Track 1",
    routedLocal: "Routed to local model",
    routedRemote: "Routed to Gemma 4 (remote)",
    langToggleLabel: "العربية",
  },
  ar: {
    dir: "rtl",
    title_html: "الموجّه الهجين للذكاء الاصطناعي",
    brandName: "الموجّه الهجين",
    title: "وكيل التوجيه الهجين للذكاء الاصطناعي",
    subtitle: "اطرح سؤالاً برمجياً، وشاهده يُوجَّه لأرخص نموذج قادر فعلاً على الإجابة عليه.",
    localCaption: "النموذج المحلي — بسيط، رخيص، سريع",
    remoteCaption: "Gemma 4 (بعيد) — استدلال معقد",
    placeholder: "مثال: صلّح الفاصلة المنقوطة الناقصة في هذه الدالة",
    askBtn: "اسأل",
    answerLabel: "الإجابة",
    statsTitle: "إحصائيات الجلسة",
    resetBtn: "إعادة تعيين",
    statLocal: "أسئلة محلية",
    statRemote: "أسئلة بعيدة",
    statCost: "التكلفة الفعلية",
    statSavings: "التوفير مقابل كل شيء بعيد",
    barBaseline: "لو كل شيء ذهب للنموذج البعيد",
    barActual: "مع نظام التوجيه",
    footNote: "صُنع لهاكاثون مطوري الذكاء الاصطناعي من AMD - المسار الأول",
    routedLocal: "تم التوجيه للنموذج المحلي",
    routedRemote: "تم التوجيه إلى Gemma 4 (بعيد)",
    langToggleLabel: "English",
  },
};

let lang = "en";

function applyLang(l) {
  lang = l;
  const dict = STRINGS[l];
  document.documentElement.lang = l;
  document.documentElement.dir = dict.dir;
  document.title = dict.title_html;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] !== undefined) el.textContent = dict[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key] !== undefined) el.placeholder = dict[key];
  });
  document.getElementById("langToggle").textContent = dict.langToggleLabel;
}

document.getElementById("langToggle").addEventListener("click", () => {
  applyLang(lang === "en" ? "ar" : "en");
});

const form = document.getElementById("askForm");
const questionEl = document.getElementById("question");
const askBtn = document.getElementById("askBtn");
const routeBadge = document.getElementById("routeBadge");
const answerCard = document.getElementById("answerCard");
const answerText = document.getElementById("answerText");
const answerMeta = document.getElementById("answerMeta");

const pathLocal = document.getElementById("path-local");
const pathRemote = document.getElementById("path-remote");
const nodeLocal = document.querySelector(".node-local");
const nodeRemote = document.querySelector(".node-remote");
const travelDot = document.getElementById("travel-dot");

function animateRoute(route) {
  pathLocal.classList.remove("active-local");
  pathRemote.classList.remove("active-remote");
  nodeLocal.classList.remove("active");
  nodeRemote.classList.remove("active");

  const path = route === "local" ? pathLocal : pathRemote;
  path.classList.add(route === "local" ? "active-local" : "active-remote");
  (route === "local" ? nodeLocal : nodeRemote).classList.add("active");

  const len = path.getTotalLength();
  travelDot.classList.add("moving");
  const duration = 700;
  const start = performance.now();

  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const point = path.getPointAtLength(t * len);
    travelDot.setAttribute("cx", point.x);
    travelDot.setAttribute("cy", point.y);
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      setTimeout(() => travelDot.classList.remove("moving"), 300);
    }
  }
  requestAnimationFrame(step);
}

function fmtMoney(n) {
  return "$" + Number(n).toFixed(4);
}

function updateStats(s) {
  document.getElementById("statLocal").textContent = s.local;
  document.getElementById("statRemote").textContent = s.remote;
  document.getElementById("statCost").textContent = fmtMoney(s.actual_cost);
  document.getElementById("statSavings").textContent = s.savings_pct + "%";

  const max = Math.max(s.baseline_cost, s.actual_cost, 0.0001);
  document.getElementById("barBaseline").style.width =
    (s.baseline_cost / max) * 100 + "%";
  document.getElementById("barActual").style.width =
    (s.actual_cost / max) * 100 + "%";
  document.getElementById("barBaselineNum").textContent = fmtMoney(s.baseline_cost);
  document.getElementById("barActualNum").textContent = fmtMoney(s.actual_cost);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const question = questionEl.value.trim();
  if (!question) return;

  askBtn.disabled = true;
  routeBadge.classList.add("hidden");
  answerCard.classList.add("hidden");

  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "request_failed");

    const dict = STRINGS[lang];
    routeBadge.textContent =
      data.route === "local" ? dict.routedLocal : dict.routedRemote;
    routeBadge.className = "route-badge " + data.route;
    routeBadge.classList.remove("hidden");

    animateRoute(data.route);

    answerText.textContent = data.answer;
    answerMeta.textContent = data.elapsed_ms + " ms";
    answerCard.classList.remove("hidden");

    updateStats(data.stats);
  } catch (err) {
    answerText.textContent = "Error: " + err.message;
    answerCard.classList.remove("hidden");
  } finally {
    askBtn.disabled = false;
  }
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  await fetch("/api/reset", { method: "POST" });
  updateStats({ local: 0, remote: 0, actual_cost: 0, baseline_cost: 0, savings_pct: 0 });
});

applyLang("en");
