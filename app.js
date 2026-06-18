// ─────────────────────────────────────────────────────────────
//  GO-GETTERS E-VOTING SYSTEM — app.js
//  Firebase Firestore + Google Auth | Vanilla JS ES Modules
// ─────────────────────────────────────────────────────────────

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ─────────────────────────────────────────────────────────────
//  🔧 FIREBASE CONFIGURATION
//  Replace the values below with your actual Firebase project config.
//  Get these from: Firebase Console → Project Settings → Web App
// ─────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyBrFL2p_h1JsVwPmJSfapkGUMjLqMH3SB0",
  authDomain: "go-getters-voting.firebaseapp.com",
  projectId: "go-getters-voting",
  storageBucket: "go-getters-voting.firebasestorage.app",
  messagingSenderId: "410236062141",
  appId: "1:410236062141:web:c956dc7a1fa4183a3b2ad4"
};

// ── Init Firebase ──
const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

// ─────────────────────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────────────────────
let currentUser = null;
let pendingCandidate = null;

// ─────────────────────────────────────────────────────────────
//  PAGE NAVIGATION
// ─────────────────────────────────────────────────────────────
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById(pageId);
  if (target) target.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ─────────────────────────────────────────────────────────────
//  LOADING OVERLAY
// ─────────────────────────────────────────────────────────────
function showLoading(text = "Please wait…") {
  document.getElementById("loading-text").textContent = text;
  document.getElementById("loading-overlay").classList.remove("hidden");
}
function hideLoading() {
  document.getElementById("loading-overlay").classList.add("hidden");
}

// ─────────────────────────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────────────────────────
let toastTimeout;
function showToast(msg, duration = 3000) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 350);
  }, duration);
}

// ─────────────────────────────────────────────────────────────
//  AUTH LISTENERS
// ─────────────────────────────────────────────────────────────
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    populateVoterInfo(user);
    // Don't auto-redirect if we're on results or success pages
    const activePage = document.querySelector(".page.active");
    const skipPages = ["page-success", "page-already-voted", "page-results"];
    if (!activePage || !skipPages.includes(activePage.id)) {
      await checkAndRoute(user);
    }
  } else {
    currentUser = null;
  }
});

function populateVoterInfo(user) {
  const avatar = document.getElementById("voter-avatar");
  const name   = document.getElementById("voter-name");
  if (avatar) avatar.src = user.photoURL || "";
  if (name)   name.textContent = user.displayName || user.email;
}

// ─────────────────────────────────────────────────────────────
//  GOOGLE SIGN-IN
// ─────────────────────────────────────────────────────────────
async function signInWithGoogle() {
  showLoading("Connecting to Google…");
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, provider);
    // onAuthStateChanged handles the rest
  } catch (err) {
    hideLoading();
    if (err.code !== "auth/popup-closed-by-user") {
      showToast("Sign-in failed. Please try again.");
      console.error("Sign-in error:", err);
    }
  }
}

// ─────────────────────────────────────────────────────────────
//  CHECK IF USER HAS VOTED → ROUTE
// ─────────────────────────────────────────────────────────────
async function checkAndRoute(user) {
  showLoading("Checking your voting status…");
  try {
    const votesRef = collection(db, "votes");
    const q = query(votesRef, where("voterEmail", "==", user.email));
    const snap = await getDocs(q);

    hideLoading();

    if (!snap.empty) {
      // User has already voted
      const voteData = snap.docs[0].data();
      document.getElementById("already-email").textContent = user.email;
      document.getElementById("already-candidate-name").textContent = voteData.candidateName;
      showPage("page-already-voted");
    } else {
      // User can vote
      showPage("page-voting");
    }
  } catch (err) {
    hideLoading();
    showToast("Error checking status. Please try again.");
    console.error("Firestore error:", err);
  }
}

// ─────────────────────────────────────────────────────────────
//  SUBMIT VOTE
// ─────────────────────────────────────────────────────────────
async function submitVote(candidateName) {
  if (!currentUser) {
    showToast("Please sign in first.");
    return;
  }

  showLoading("Recording your vote…");
  closeModal();

  try {
    // Double-check: ensure vote hasn't been cast (race-condition guard)
    const votesRef = collection(db, "votes");
    const q = query(votesRef, where("voterEmail", "==", currentUser.email));
    const snap = await getDocs(q);

    if (!snap.empty) {
      hideLoading();
      const voteData = snap.docs[0].data();
      document.getElementById("already-email").textContent = currentUser.email;
      document.getElementById("already-candidate-name").textContent = voteData.candidateName;
      showPage("page-already-voted");
      return;
    }

    // Write vote document
    await addDoc(votesRef, {
      voterEmail:    currentUser.email,
      voterName:     currentUser.displayName || "",
      candidateName: candidateName,
      timestamp:     serverTimestamp()
    });

    hideLoading();
    document.getElementById("success-candidate-name").textContent = candidateName;
    showPage("page-success");

  } catch (err) {
    hideLoading();
    showToast("Failed to record your vote. Please try again.");
    console.error("Vote submission error:", err);
  }
}

// ─────────────────────────────────────────────────────────────
//  MODAL HELPERS
// ─────────────────────────────────────────────────────────────
function openModal(candidate) {
  pendingCandidate = candidate;
  document.getElementById("modal-candidate-name").textContent = candidate;
  document.getElementById("confirm-modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("confirm-modal").classList.add("hidden");
  pendingCandidate = null;
}

// ─────────────────────────────────────────────────────────────
//  RESULTS
// ─────────────────────────────────────────────────────────────
const CANDIDATES = [
  "Ibukunoluwapo Aluko",
  "Charles Akparawa",
  "Emem Udoekpo"
];

async function loadResults() {
  showLoading("Fetching results…");
  try {
    const snap = await getDocs(collection(db, "votes"));
    hideLoading();

    const counts = {};
    CANDIDATES.forEach(c => (counts[c] = 0));
    snap.forEach(doc => {
      const data = doc.data();
      if (counts.hasOwnProperty(data.candidateName)) {
        counts[data.candidateName]++;
      }
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    document.getElementById("total-votes-count").textContent = total;

    // Sort by votes descending
    const sorted = CANDIDATES
      .map(name => ({ name, votes: counts[name] }))
      .sort((a, b) => b.votes - a.votes);

    // Winner banner
    const winnerBanner = document.getElementById("winner-banner");
    if (total > 0) {
      const leader = sorted[0];
      document.getElementById("winner-name").textContent = leader.name;
      document.getElementById("winner-votes").textContent =
        `${leader.votes} vote${leader.votes !== 1 ? "s" : ""} · ${total > 0 ? Math.round((leader.votes / total) * 100) : 0}%`;
      winnerBanner.classList.remove("hidden");
    } else {
      winnerBanner.classList.add("hidden");
    }

    // Results cards
    const container = document.getElementById("results-cards");
    container.innerHTML = "";
    sorted.forEach((item, idx) => {
      const pct = total > 0 ? Math.round((item.votes / total) * 100) : 0;
      const isLeader = idx === 0 && total > 0;

      const card = document.createElement("div");
      card.className = `result-card${isLeader ? " is-leader" : ""}`;
      card.style.animationDelay = `${idx * 0.08}s`;
      card.innerHTML = `
        <div class="result-row">
          <span class="result-name">${item.name}</span>
          <div style="display:flex;align-items:center;gap:8px;">
            ${isLeader ? '<span class="result-badge">Leading</span>' : ""}
            <span class="result-votes">${item.votes} vote${item.votes !== 1 ? "s" : ""}</span>
          </div>
        </div>
        <div class="result-bar-wrap">
          <div class="result-bar" style="width: 0%"></div>
        </div>
        <span class="result-pct">${pct}%</span>
      `;
      container.appendChild(card);

      // Animate bar after render
      requestAnimationFrame(() => {
        setTimeout(() => {
          const bar = card.querySelector(".result-bar");
          if (bar) bar.style.width = `${pct}%`;
        }, 80 + idx * 80);
      });
    });

  } catch (err) {
    hideLoading();
    showToast("Failed to load results. Please try again.");
    console.error("Results error:", err);
  }
}

// ─────────────────────────────────────────────────────────────
//  EVENT BINDINGS
// ─────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {

  // ── Landing: Start Voting ──
  document.getElementById("btn-start").addEventListener("click", async () => {
    if (currentUser) {
      await checkAndRoute(currentUser);
    } else {
      await signInWithGoogle();
    }
  });

  // ── Vote buttons ──
  document.querySelectorAll(".btn-vote").forEach(btn => {
    btn.addEventListener("click", () => {
      const candidate = btn.dataset.candidate;
      openModal(candidate);
    });
  });

  // ── Confirm modal ──
  document.getElementById("btn-confirm-vote").addEventListener("click", () => {
    if (pendingCandidate) submitVote(pendingCandidate);
  });
  document.getElementById("btn-cancel-vote").addEventListener("click", closeModal);
  document.getElementById("confirm-modal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // ── Logout ──
  document.getElementById("btn-logout").addEventListener("click", async () => {
    await signOut(auth);
    showPage("page-landing");
    showToast("Signed out successfully.");
  });

  // ── Success → Results ──
  document.getElementById("btn-view-results").addEventListener("click", async () => {
    showPage("page-results");
    await loadResults();
  });

  // ── Already voted → Results ──
  document.getElementById("btn-already-results").addEventListener("click", async () => {
    showPage("page-results");
    await loadResults();
  });

  // ── Results: Back ──
  document.getElementById("btn-back-home").addEventListener("click", () => {
    showPage("page-landing");
  });

  // ── Results: Refresh ──
  document.getElementById("btn-refresh-results").addEventListener("click", async () => {
    await loadResults();
    showToast("Results refreshed.");
  });

});
