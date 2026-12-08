import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// ---------- Firebase ----------
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);
const scoresCol = collection(db, "scores");

let user = null;
onAuthStateChanged(auth, (u) => { user = u; });

async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

// ---------- הגדרות משחק ----------
const GAME_MS = 30_000;
const HOLES = 9;
const SHOW_START = 950;  // זמן הופעה בתחילת המשחק (ms)
const SHOW_END = 450;    // זמן הופעה בסוף המשחק (ms)
const GOLD_CHANCE = 0.12;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const screens = { start: $("screen-start"), game: $("screen-game"), end: $("screen-end") };
const nicknameInput = $("nickname");
const grid = $("grid");

function show(name) {
  for (const [k, el] of Object.entries(screens)) el.classList.toggle("active", k === name);
  window.scrollTo(0, 0);
}

// כינוי שמור לנוחות בלבד (בדפדפן של השחקן)
try { nicknameInput.value = localStorage.getItem("nickname") || ""; } catch {}

// בניית הלוח
const holes = [];
for (let i = 0; i < HOLES; i++) {
  const btn = document.createElement("button");
  btn.className = "hole";
  btn.type = "button";
  btn.setAttribute("aria-label", `חור ${i + 1}`);
  btn.innerHTML = '<span class="mole">🐹</span>';
  btn.addEventListener("pointerdown", (e) => { e.preventDefault(); whack(i); });
  grid.appendChild(btn);
  holes.push(btn);
}

// ---------- לוגיקת משחק ----------
let state = null;

function startGame() {
  state = {
    score: 0, startAt: performance.now(), active: -1, gold: false,
    lastHole: -1, hideTimer: null, nextTimer: null, tick: null, over: false,
  };
  $("score").textContent = "0";
  holes.forEach((h) => h.className = "hole");
  show("game");
  state.tick = setInterval(updateClock, 100);
  state.nextTimer = setTimeout(spawn, 500);
}

function elapsed() { return performance.now() - state.startAt; }

function updateClock() {
  const left = Math.max(0, GAME_MS - elapsed());
  $("time").textContent = (left / 1000).toFixed(1);
  $("timebar-fill").style.width = `${(left / GAME_MS) * 100}%`;
  if (left <= 0) endGame();
}

function spawn() {
  if (state.over) return;
  let i;
  do { i = Math.floor(Math.random() * HOLES); } while (i === state.lastHole);
  state.lastHole = i;
  state.active = i;
  state.gold = Math.random() < GOLD_CHANCE;
  const h = holes[i];
  h.className = "hole up" + (state.gold ? " gold" : "");
  h.querySelector(".mole").textContent = state.gold ? "⭐" : "🐹";

  const progress = Math.min(1, elapsed() / GAME_MS);
  const showFor = SHOW_START - (SHOW_START - SHOW_END) * progress;
  state.hideTimer = setTimeout(() => hideAndNext(i, 150 + Math.random() * 250), showFor);
}

function hideAndNext(i, gap) {
  clearTimeout(state.hideTimer);
  if (state.active === i) state.active = -1;
  holes[i].className = "hole";
  if (!state.over) state.nextTimer = setTimeout(spawn, gap);
}

function whack(i) {
  if (!state || state.over || state.active !== i) return;
  const pts = state.gold ? 3 : 1;
  state.score += pts;
  state.active = -1;
  $("score").textContent = state.score;
  const h = holes[i];
  h.classList.add("hit");
  const pop = document.createElement("span");
  pop.className = "pop";
  pop.textContent = `+${pts}`;
  h.appendChild(pop);
  setTimeout(() => pop.remove(), 600);
  clearTimeout(state.hideTimer);
  setTimeout(() => {
    h.className = "hole";
    if (!state.over) state.nextTimer = setTimeout(spawn, 120 + Math.random() * 180);
  }, 180);
}

async function endGame() {
  if (state.over) return;
  state.over = true;
  clearInterval(state.tick);
  clearTimeout(state.hideTimer);
  clearTimeout(state.nextTimer);
  holes.forEach((h) => h.className = "hole");

  const score = state.score;
  $("final-score").textContent = score;
  $("save-status").textContent = "שומר תוצאה…";
  $("board-end").innerHTML = "";
  show("end");

  let myDocId = null;
  try {
    const u = await ensureSignedIn();
    const ref = await addDoc(scoresCol, {
      uid: u.uid,
      nickname: currentNickname(),
      score,
      createdAt: serverTimestamp(),
    });
    myDocId = ref.id;
    $("save-status").textContent = "✅ התוצאה נשמרה!";
  } catch (err) {
    console.error(err);
    $("save-status").textContent = "⚠️ לא הצלחנו לשמור את התוצאה.";
  }
  loadBoard($("board-end"), myDocId);
}

// ---------- לוח מובילים ----------
async function loadBoard(listEl, highlightId = null) {
  listEl.innerHTML = '<li class="muted">טוען…</li>';
  try {
    const snap = await getDocs(query(scoresCol, orderBy("score", "desc"), limit(10)));
    listEl.innerHTML = "";
    if (snap.empty) {
      listEl.innerHTML = '<li class="muted">עדיין אין תוצאות. תהיו הראשונים!</li>';
      return;
    }
    snap.forEach((doc) => {
      const d = doc.data();
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = d.nickname;          // textContent – הגנה מ-XSS
      const s = document.createElement("span");
      s.className = "s";
      s.textContent = d.score;
      li.append(name, s);
      if (doc.id === highlightId) li.classList.add("me");
      listEl.appendChild(li);
    });
  } catch (err) {
    console.error(err);
    listEl.innerHTML = '<li class="error">שגיאה בטעינת לוח המובילים</li>';
  }
}

// ---------- כינוי וכפתורים ----------
function currentNickname() {
  return nicknameInput.value.trim().slice(0, 20);
}

$("start-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("start-error");
  err.hidden = true;
  const nick = currentNickname();
  if (!nick) { err.textContent = "נא להזין כינוי"; err.hidden = false; return; }
  try { localStorage.setItem("nickname", nick); } catch {}
  const btn = $("start-btn");
  btn.disabled = true;
  try {
    await ensureSignedIn();
    startGame();
  } catch (ex) {
    console.error(ex);
    err.textContent = "שגיאת התחברות. נסו שוב.";
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
});

$("again-btn").addEventListener("click", startGame);
$("home-btn").addEventListener("click", () => { show("start"); loadBoard($("board-start")); });

loadBoard($("board-start"));
