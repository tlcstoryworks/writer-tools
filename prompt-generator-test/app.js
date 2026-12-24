(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const CATEGORIES = [
    ["WHO","Who is involved?","var(--pg-who)"],["WHAT","What is happening or present?","var(--pg-what)"],
    ["WHEN","When does it happen?","var(--pg-when)"],["WHERE","Where does it happen?","var(--pg-where)"],
    ["WHY","Why does someone act?","var(--pg-why)"],["HOW","How does something happen?","var(--pg-how)"]
  ];
  let promptBank = null, currentChallenge = null, mode = "dice";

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
    $("category-choices").innerHTML = CATEGORIES.map(([code,description,color]) =>
      '<label class="category-choice" style="--category-color:' + color + '">' +
      '<input type="checkbox" value="' + code + '" class="category-check">' +
      '<span><strong>' + code + '</strong><small>' + description + '</small></span>' +
      '<select class="quantity-select" aria-label="' + code + ' prompt count" disabled>' +
      '<option value="1">1 prompt</option><option value="2">2 prompts</option><option value="3">3 prompts</option><option value="4">4 prompts</option></select></label>'
    ).join("");
    document.querySelectorAll(".category-check").forEach(check => check.addEventListener("change", () => {
      check.closest(".category-choice").querySelector("select").disabled = !check.checked;
      updateManualHint();
    }));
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
      const bank = promptBank.categories[category], prompts = [], promptRolls = [];
      for (let i = 0; i < count; i++) {
        const number = TLC_PROMPT_ENGINE.rollDie(100), prompt = bank[number - 1];
        prompts.push({ ...prompt, kept:false, locked:false });
        promptRolls.push({ die:number, promptId:prompt.id });
      }
      return { category, countRoll:null, count, prompts, promptRolls };
    });
    return { schemaVersion:1, generatedAt:new Date().toISOString(), method:"manual",
      categoryCountRoll:null, categoryCount:categories.length, categoryRolls:[],
      selectedCategories:categories.map(group=>group.category), categories, rerollHistory:[] };
  }
  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[char]);
  }
  function renderChallenge(challenge) {
    currentChallenge = challenge;
    if (!Array.isArray(challenge.rerollHistory)) challenge.rerollHistory = [];
    $("results-section").hidden = false;
    const total = challenge.categories.reduce((sum,group)=>sum+group.prompts.length,0);
    $("result-summary").textContent = challenge.categories.length + " categor" +
      (challenge.categories.length === 1 ? "y" : "ies") + " · " + total + " story ingredients";
    $("results-grid").innerHTML = challenge.categories.map(group => {
      const color = CATEGORIES.find(item=>item[0]===group.category)[2];
      const prompts = group.prompts.map(prompt =>
        '<article class="prompt-item ' + (prompt.kept?"is-kept ":"") + (prompt.locked?"is-locked":"") +
        '" data-category="' + group.category + '" data-prompt-id="' + safeText(prompt.id) + '">' +
        '<div class="prompt-topline"><span class="prompt-number">' + safeText(prompt.id) + '</span><div class="prompt-controls">' +
        '<button type="button" class="prompt-action keep-action" data-action="keep" aria-pressed="' + Boolean(prompt.kept) + '">' + (prompt.kept?"✓ Kept":"Keep") + '</button>' +
        '<button type="button" class="prompt-action lock-action" data-action="lock" aria-pressed="' + Boolean(prompt.locked) + '">' + (prompt.locked?"🔒 Locked":"Lock") + '</button>' +
        '<button type="button" class="prompt-action" data-action="reroll" ' + (prompt.locked?"disabled":"") + '>↻ Reroll</button>' +
        '<button type="button" class="prompt-action" data-action="reveal" aria-expanded="false">Details</button></div></div>' +
        '<div class="prompt-text">' + safeText(prompt.prompt) + '</div><div class="prompt-subcategory">' + safeText(prompt.subcategory) + '</div>' +
        '<div class="prompt-tags">' + (prompt.tags||[]).map(tag=>'<span class="prompt-tag">' + safeText(tag) + '</span>').join("") + '</div>' +
        '<div class="prompt-notes" hidden>' + (prompt.notes ? safeText(prompt.notes) : "No additional notes for this prompt.") + '</div></article>'
      ).join("");
      return '<article class="result-card" style="--category-color:' + color + '">' +
        '<header class="result-card-head"><span class="result-category">' + group.category + '</span><span class="result-count">' +
        group.prompts.length + ' ' + (group.prompts.length===1?"ingredient":"ingredients") + '</span></header>' +
        '<div class="prompt-list">' + prompts + '</div></article>';
    }).join("");
    renderRollLog(challenge);
    $("results-heading").focus?.();
  }
  function renderRollLog(challenge) {
    const lines = [];
    if (challenge.method === "dice") {
      lines.push("<p>Category count: 1d6 → " + challenge.categoryCountRoll + " (" + challenge.categoryCount + " categories)</p>");
      challenge.categoryRolls.forEach((roll,index) => lines.push("<p>Category roll " + (index+1) + ": d6 → " + roll.die + " = " + roll.category + (roll.duplicate ? " · duplicate, rerolled" : "") + "</p>"));
    } else lines.push("<p>Categories selected manually.</p>");
    challenge.categories.forEach(group => {
      lines.push(group.countRoll ? "<p>" + group.category + " quantity: 1d4 → " + group.countRoll + "</p>" : "<p>" + group.category + " quantity: chosen manually → " + group.count + "</p>");
      group.promptRolls.forEach(roll => lines.push("<p>" + group.category + " prompt: 1d100 → " + roll.die + " = " + roll.promptId + "</p>"));
    });
    (challenge.rerollHistory||[]).forEach(item => lines.push("<p>Reroll · " + item.category + ": " + item.previousId + " → " + item.promptId + " (d100 " + item.rolls.join(", ") + ")</p>"));
    $("roll-log").innerHTML = lines.join("");
  }
  function challengeText() {
    if (!currentChallenge) return "";
    return currentChallenge.categories.map(group => group.category + "\n" + group.prompts.map(p =>
      (p.kept?"★ ":"") + (p.locked?"🔒 ":"") + p.id + " · " + p.prompt + " (" + p.subcategory + ")"
    ).join("\n")).join("\n\n") + "\n\nStory ingredients, not instructions. The story is yours to make.";
  }
  function findPrompt(category,id) {
    const group = currentChallenge?.categories.find(item=>item.category===category);
    if (!group) return null;
    const index = group.prompts.findIndex(item=>item.id===id);
    return index < 0 ? null : {group,index,prompt:group.prompts[index]};
  }
  function drawReplacement(group,index) {
    const previous = group.prompts[index];
    if (previous.locked) return false;
    const excludeIds = group.prompts.filter((_,i)=>i!==index).map(item=>item.id);
    const result = TLC_PROMPT_ENGINE.rerollPrompt({promptBank,category:group.category,excludeIds});
    group.prompts[index] = result.prompt;
    group.promptRolls[index] = {die:result.die,promptId:result.prompt.id};
    currentChallenge.rerollHistory.push({category:group.category,previousId:previous.id,promptId:result.prompt.id,rolls:result.rolls});
    return true;
  }
  function handlePromptAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button || !currentChallenge) return;
    const item = button.closest(".prompt-item");
    if (!item) return;
    const found = findPrompt(item.dataset.category,item.dataset.promptId);
    if (!found) return;
    const group = found.group, index = found.index, prompt = found.prompt, action = button.dataset.action;
    if (action === "keep") {
      prompt.kept = !prompt.kept;
      $("status").textContent = prompt.kept ? prompt.id + " will stay when you reroll unkept prompts." : prompt.id + " is no longer marked to keep.";
    } else if (action === "lock") {
      prompt.locked = !prompt.locked;
      $("status").textContent = prompt.locked ? prompt.id + " is locked against rerolls." : prompt.id + " is unlocked.";
    } else if (action === "reroll") {
      try {
        if (!drawReplacement(group,index)) return;
        $("status").textContent = "Prompt rerolled.";
      } catch (error) { $("status").textContent = error.message; return; }
    } else if (action === "reveal") {
      const notes = item.querySelector(".prompt-notes"), opening = notes.hidden;
      notes.hidden = !opening;
      button.setAttribute("aria-expanded",String(opening));
      button.textContent = opening ? "Hide details" : "Details";
      return;
    }
    renderChallenge(currentChallenge);
  }
  function rerollUnkept() {
    if (!currentChallenge) return;
    let changed = 0;
    try {
      currentChallenge.categories.forEach(group => group.prompts.forEach((prompt,index) => {
        if (!prompt.kept && !prompt.locked) { drawReplacement(group,index); changed += 1; }
      }));
      renderChallenge(currentChallenge);
      $("status").textContent = changed
        ? changed + " unkept ingredient" + (changed===1?" was":"s were") + " rerolled. Kept and locked prompts stayed in place."
        : "Nothing to reroll—every ingredient is kept or locked.";
    } catch (error) { $("status").textContent = error.message; }
  }

  $("roll-button").addEventListener("click", () => {
    try { renderChallenge(TLC_PROMPT_ENGINE.generateChallenge({promptBank})); $("status").textContent = "The dice have spoken. Your challenge is ready."; }
    catch (error) { $("status").textContent = error.message; }
  });
  $("build-button").addEventListener("click", () => {
    try { renderChallenge(generateManualChallenge()); $("status").textContent = "Your challenge is ready. Make it yours."; }
    catch (error) { $("status").textContent = error.message; }
  });
  $("new-button").addEventListener("click", () => {
    if (mode === "dice") $("roll-button").click(); else $("build-button").click();
    $("results-section").scrollIntoView({behavior:"smooth",block:"start"});
  });
  $("reroll-unkept-button").addEventListener("click",rerollUnkept);
  $("results-grid").addEventListener("click",handlePromptAction);
  $("copy-button").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(challengeText()); $("status").textContent = "Challenge copied to your clipboard."; }
    catch { $("status").textContent = "Clipboard access isn't available in this browser."; }
  });
  document.querySelectorAll(".mode-button").forEach(button=>button.addEventListener("click",()=>setMode(button.dataset.mode)));
  loadBank().then(() => {
    $("roll-button").disabled = false; $("build-button").disabled = false;
    $("status").textContent = "600 Core prompts loaded. Ready when you are.";
  }).catch(error => {
    $("status").textContent = error.message; $("roll-button").disabled = true; $("build-button").disabled = true;
  });
  $("roll-button").disabled = true; $("build-button").disabled = true; setMode("dice");
})();