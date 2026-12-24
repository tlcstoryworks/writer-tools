(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const CATEGORIES = [
    ["WHO","Who is involved?","var(--pg-who)"],
    ["WHAT","What is happening or present?","var(--pg-what)"],
    ["WHEN","When does it happen?","var(--pg-when)"],
    ["WHERE","Where does it happen?","var(--pg-where)"],
    ["WHY","Why does someone act?","var(--pg-why)"],
    ["HOW","How does something happen?","var(--pg-how)"]
  ];
  let promptBank = null;
  let currentChallenge = null;
  let mode = "dice";

  async function loadBank() {
    const response = await fetch("data/prompts.json");
    if (!response.ok) throw new Error("The prompt bank could not be loaded (" + response.status + ").");
    const bank = await response.json();
    const errors = TLC_PROMPT_ENGINE.validatePromptBank(bank);
    if (errors.length) throw new Error(errors.join(" "));
    promptBank = bank;
    renderCategoryChoices();
  }

  function renderCategoryChoices() {
    $("category-choices").innerHTML = CATEGORIES.map(([code,description,color]) => `
      <label class="category-choice" style="--category-color:${color}">
        <input type="checkbox" value="${code}" class="category-check">
        <span><strong>${code}</strong><small>${description}</small></span>
        <select class="quantity-select" aria-label="${code} prompt count" disabled>
          <option value="1">1 prompt</option><option value="2">2 prompts</option>
          <option value="3">3 prompts</option><option value="4">4 prompts</option>
        </select>
      </label>`).join("");
    document.querySelectorAll(".category-check").forEach(check => {
      check.addEventListener("change", () => {
        check.closest(".category-choice").querySelector("select").disabled = !check.checked;
        updateManualHint();
      });
    });
    updateManualHint();
  }

  function updateManualHint() {
    const selected = [...document.querySelectorAll(".category-check:checked")];
    $("manual-hint").textContent = selected.length
      ? selected.length + " categor" + (selected.length === 1 ? "y" : "ies") + " selected. Choose 1–4 prompts for each."
      : "Choose at least one category to begin.";
    $("build-button").disabled = selected.length === 0;
  }

  function setMode(next) {
    mode = next;
    $("dice-panel").hidden = mode !== "dice";
    $("manual-panel").hidden = mode !== "manual";
    document.querySelectorAll(".mode-button").forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $("status").textContent = mode === "dice" ? "Ready to roll." : "Choose your ingredients.";
  }

  function generateManualChallenge() {
    const selected = [...document.querySelectorAll(".category-check:checked")];
    const categories = selected.map(check => {
      const category = check.value;
      const count = Number(check.closest(".category-choice").querySelector("select").value);
      const bank = promptBank.categories[category];
      const prompts = [];
      const promptRolls = [];
      for (let i = 0; i < count; i++) {
        const number = TLC_PROMPT_ENGINE.rollDie(100);
        const prompt = bank[number - 1];
        prompts.push({ ...prompt, kept:true, locked:false });
        promptRolls.push({ die:number, promptId:prompt.id });
      }
      return { category, countRoll:null, count, prompts, promptRolls };
    });
    return {
      schemaVersion:1, generatedAt:new Date().toISOString(), method:"manual",
      categoryCountRoll:null, categoryCount:categories.length, categoryRolls:[],
      selectedCategories:categories.map(group=>group.category), categories
    };
  }

  function safeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[char]);
  }

  function renderChallenge(challenge) {
    currentChallenge = challenge;
    $("results-section").hidden = false;
    const total = challenge.categories.reduce((sum,group)=>sum+group.prompts.length,0);
    $("result-summary").textContent = challenge.categories.length + " categor" +
      (challenge.categories.length === 1 ? "y" : "ies") + " · " + total + " story ingredients";
    $("results-grid").innerHTML = challenge.categories.map(group => {
      const color = CATEGORIES.find(item=>item[0]===group.category)[2];
      return `<article class="result-card" style="--category-color:${color}">
        <header class="result-card-head"><span class="result-category">${group.category}</span><span class="result-count">${group.prompts.length} ${group.prompts.length===1?"ingredient":"ingredients"}</span></header>
        <div class="prompt-list">${group.prompts.map(prompt=>`
          <div class="prompt-item">
            <span class="prompt-number">${safeText(prompt.id)}</span>
            <div class="prompt-text">${safeText(prompt.prompt)}</div>
            <div class="prompt-subcategory">${safeText(prompt.subcategory)}</div>
            <div class="prompt-tags">${prompt.tags.map(tag=>`<span class="prompt-tag">${safeText(tag)}</span>`).join("")}</div>
          </div>`).join("")}</div>
      </article>`;
    }).join("");
    renderRollLog(challenge);
    $("results-heading").focus?.();
  }

  function renderRollLog(challenge) {
    const lines = [];
    if (challenge.method === "dice") {
      lines.push("<p>Category count: 1d6 → " + challenge.categoryCountRoll + " (" + challenge.categoryCount + " categories)</p>");
      challenge.categoryRolls.forEach((roll,index) => {
        lines.push("<p>Category roll " + (index+1) + ": d6 → " + roll.die + " = " + roll.category +
          (roll.duplicate ? " · duplicate, rerolled" : "") + "</p>");
      });
    } else {
      lines.push("<p>Categories selected manually.</p>");
    }
    challenge.categories.forEach(group => {
      if (group.countRoll) lines.push("<p>" + group.category + " quantity: 1d4 → " + group.countRoll + "</p>");
      else lines.push("<p>" + group.category + " quantity: chosen manually → " + group.count + "</p>");
      group.promptRolls.forEach(roll => lines.push("<p>" + group.category + " prompt: 1d100 → " + roll.die + " = " + roll.promptId + "</p>"));
    });
    $("roll-log").innerHTML = lines.join("");
  }

  function challengeText() {
    if (!currentChallenge) return "";
    return currentChallenge.categories.map(group =>
      group.category + "\n" + group.prompts.map(p => p.id + " · " + p.prompt + " (" + p.subcategory + ")").join("\n")
    ).join("\n\n") + "\n\nStory ingredients, not instructions. The story is yours to make.";
  }

  $("roll-button").addEventListener("click", () => {
    try {
      const challenge = TLC_PROMPT_ENGINE.generateChallenge({ promptBank });
      renderChallenge(challenge);
      $("status").textContent = "The dice have spoken. Your challenge is ready.";
    } catch (error) { $("status").textContent = error.message; }
  });
  $("build-button").addEventListener("click", () => {
    try {
      const challenge = generateManualChallenge();
      renderChallenge(challenge);
      $("status").textContent = "Your challenge is ready. Make it yours.";
    } catch (error) { $("status").textContent = error.message; }
  });
  $("new-button").addEventListener("click", () => {
    if (mode === "dice") $("roll-button").click();
    else $("build-button").click();
    $("results-section").scrollIntoView({ behavior:"smooth", block:"start" });
  });
  $("copy-button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(challengeText());
      $("status").textContent = "Challenge copied to your clipboard.";
    } catch {
      $("status").textContent = "Clipboard access isn't available in this browser.";
    }
  });
  document.querySelectorAll(".mode-button").forEach(button => button.addEventListener("click",()=>setMode(button.dataset.mode)));

  loadBank().then(() => {
    $("roll-button").disabled = false;
    $("build-button").disabled = false;
    $("status").textContent = "600 Core prompts loaded. Ready when you are.";
  }).catch(error => {
    $("status").textContent = error.message;
    $("roll-button").disabled = true;
    $("build-button").disabled = true;
  });
  $("roll-button").disabled = true;
  $("build-button").disabled = true;
  setMode("dice");
})();
