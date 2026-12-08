// Change this if your server runs on another port (e.g. uvicorn main:app --port 2200)
const API_URL = "https://mental-health-score-1-6l2z.onrender.com";

const countries = ["India","USA","Canada","Australia","UK","Germany","Mexico","Turkey","France","Brazil","China","Japan",
  "South Korea","Russia","Italy","Spain","Netherlands","Sweden","Norway","Denmark","Switzerland","Pakistan","Bangladesh",
  "Nepal","Sri Lanka","Indonesia","Philippines","Vietnam","Thailand","Malaysia","Singapore","UAE","Saudi Arabia","Egypt",
  "Nigeria","South Africa","Kenya","Argentina","Chile","Colombia","Ireland","New Zealand","Other"];

const FIELDS = ["age","gender","country","academic_Level","Most_Used_Platform","Purpose_Of_Use",
  "Avg_Daily_Usage_Hours","Daily_Unlocks","Study_Hours","Physical_Activity_Hours","Sleep_Hours_Per_Night","Stress_Level"];

const $ = (id) => document.getElementById(id);
const form = $("form"), btn = $("submit"), panel = $("panel");
const needle = $("needle"), fillArc = $("fill"), scoreEl = $("score");

$("countries").innerHTML = countries.map((c) => `<option value="${c}">`).join("");

/* ---- gauge ticks (0 to 10) ---- */
(function buildTicks() {
  const g = $("ticks"), NS = "http://www.w3.org/2000/svg";
  for (let i = 0; i <= 10; i++) {
    const a = (-90 + i * 18) * Math.PI / 180;
    const r1 = 136, r2 = i % 5 === 0 ? 150 : 144;
    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", 150 + r1 * Math.sin(a));
    line.setAttribute("y1", 150 - r1 * Math.cos(a));
    line.setAttribute("x2", 150 + r2 * Math.sin(a));
    line.setAttribute("y2", 150 - r2 * Math.cos(a));
    line.setAttribute("class", "tick" + (i % 5 === 0 ? " major" : ""));
    g.appendChild(line);
  }
})();

/* ---- progress bar ---- */
function updateProgress() {
  const f = new FormData(form);
  const done = FIELDS.filter((n) => { const v = f.get(n); return v !== null && String(v).trim() !== ""; }).length;
  const pct = Math.round(done / FIELDS.length * 100);
  $("pbar").style.width = pct + "%";
  $("ptext").textContent = done === FIELDS.length ? "All answered. Ready to check." : `${done} of ${FIELDS.length} answered`;
}
form.addEventListener("input", updateProgress);
form.addEventListener("change", updateProgress);
form.addEventListener("reset", () => setTimeout(updateProgress, 0));

/* ---- helpers ---- */
const setState = (s) => { panel.dataset.state = s; };

function resetGauge() {
  needle.style.setProperty("--angle", "-90deg");
  fillArc.style.strokeDashoffset = 100;
  scoreEl.textContent = "–";
}

function verdictFor(score) {
  if (score >= 8)   return { label: "Strong",       tone: "#8fd6b5", text: "Habits and wellbeing line up well in this profile." };
  if (score >= 6.5) return { label: "Steady",       tone: "#e8d48c", text: "A balanced picture, with room to improve." };
  if (score >= 5)   return { label: "Under strain", tone: "#e6b48a", text: "Screen time, sleep or stress may be weighing on this score." };
  return               { label: "Low",          tone: "#dc9a9a", text: "This profile points to a low score. Support from someone you trust can help." };
}

function countUp(target) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scoreEl.textContent = target.toFixed(1);
    return;
  }
  const start = performance.now(), dur = 1500;
  (function tick(now) {
    const t = Math.min((now - start) / dur, 1);
    scoreEl.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(1);
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = $("confetti"), colors = ["#3fe0a8", "#f0c46a", "#4db89a", "#17a37a", "#f08a73"];
  box.innerHTML = "";
  for (let i = 0; i < 22; i++) {
    const p = document.createElement("i"), ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 130;
    p.style.setProperty("--c", colors[i % colors.length]);
    p.style.setProperty("--x", Math.cos(ang) * dist + "px");
    p.style.setProperty("--y", Math.sin(ang) * dist - 40 + "px");
    p.style.animationDelay = Math.random() * 0.15 + "s";
    box.appendChild(p);
  }
  setTimeout(() => { box.innerHTML = ""; }, 1600);
}

function showScore(score) {
  const v = verdictFor(score);
  $("verdict").textContent = v.label;
  $("verdict-text").textContent = v.text;
  panel.style.setProperty("--tone", v.tone);
  setState("done");
  const clamped = Math.max(0, Math.min(score, 10));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    needle.style.setProperty("--angle", (clamped * 18 - 90) + "deg");
    fillArc.style.strokeDashoffset = 100 - clamped * 10;
    countUp(score);
    if (score >= 6.5) setTimeout(confetti, 1100);
  }));
}

function showError(items) {
  const ul = $("error-list");
  ul.innerHTML = "";
  items.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  resetGauge();
  setState("error");
}

function describe422(detail) {
  if (!Array.isArray(detail)) return [String(detail || "The server could not process this input.")];
  return detail.map((d) => `${d.loc.slice(1).join(" › ")}: ${d.msg}`);
}

/* ---- submit ---- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) { form.reportValidity(); return; }

  const f = new FormData(form);
  const payload = {
    age: parseInt(f.get("age"), 10),
    gender: f.get("gender"),
    country: f.get("country").trim(),
    academic_Level: f.get("academic_Level"),            // matches the field name in StudentData
    Most_Used_Platform: f.get("Most_Used_Platform"),
    Purpose_Of_Use: f.get("Purpose_Of_Use"),
    Avg_Daily_Usage_Hours: parseFloat(f.get("Avg_Daily_Usage_Hours")),
    Daily_Unlocks: parseInt(f.get("Daily_Unlocks"), 10),
    Study_Hours: parseFloat(f.get("Study_Hours")),
    Physical_Activity_Hours: parseFloat(f.get("Physical_Activity_Hours")),
    Sleep_Hours_Per_Night: parseFloat(f.get("Sleep_Hours_Per_Night")),
    Stress_Level: f.get("Stress_Level")
  };

  btn.disabled = true; btn.classList.add("loading"); $("btn-text").textContent = "Reading…";
  resetGauge();
  setState("loading");
  if (window.matchMedia("(max-width: 900px)").matches) panel.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    const res = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) { showError(describe422(data.detail)); return; }
    const score = Number(data.predicted_mental_health_score);
    if (!Number.isFinite(score)) { showError(["The server returned an unexpected response."]); return; }
    showScore(score);
  } catch (err) {
    showError([`Couldn't reach the API at ${API_URL}.`, "Check that uvicorn is running.", "Check the port in API_URL at the top of script.js."]);
  } finally {
    btn.disabled = false; btn.classList.remove("loading"); $("btn-text").textContent = "Check my score";
  }
});

/* ---- panel buttons ---- */
function backToForm(clear) {
  if (clear) form.reset();
  resetGauge();
  setState("idle");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}
$("again").addEventListener("click", () => backToForm(true));
$("retry").addEventListener("click", () => backToForm(false));

resetGauge();
updateProgress();
