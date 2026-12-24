(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const isViewer = params.has("viewer");
  const interactive = isViewer && params.get("control") === "1";
  const isControl = params.has("control") && !isViewer;
  const KEY = "tlc-prompt-stream-state-v1";
  const CHANNEL = "tlc-prompt-stream-v1";
  const colors = {WHO:"var(--pg-who)",WHAT:"var(--pg-what)",WHEN:"var(--pg-when)",WHERE:"var(--pg-where)",WHY:"var(--pg-why)",HOW:"var(--pg-how)"};
  let bank = null, state = null, channel = null;

  function readState(){try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch{return null}}
  function publish(next){state=next;localStorage.setItem(KEY,JSON.stringify(state));if(channel)channel.postMessage(state);render();}
  function totalPrompts(){return state?.challenge?.categories?.reduce((n,g)=>n+g.prompts.length,0)||0}
  function flattened(){return (state?.challenge?.categories||[]).flatMap(g=>g.prompts.map((p)=>({...p,category:g.category})))}
  function current(){const all=flattened();return all[Math.min(state?.cursor||0,Math.max(0,all.length-1))]||null}
  function render(){
    if(!isViewer){$("layout-select").value=state?.layout||"single";const url=new URL("stream.html",location.href);url.search="viewer";$("viewer-url").textContent=url.href;const fallback=new URL("stream.html",location.href);fallback.search="viewer&control=1";$("fallback-url").textContent=fallback.href;$("stream-reveal").disabled=!state?.challenge||state.cursor>=totalPrompts()-1;$("stream-back").disabled=!state?.challenge||state.cursor<=0;$("stream-reroll").disabled=!current();return;}
    const content=$("viewer-content");const challenge=state?.challenge;const all=flattened();
    if(!challenge||!all.length){content.innerHTML='<p class="viewer-empty">Waiting for the host to roll a challenge…</p>';}
    else if(state.layout==="grid"){
      content.innerHTML='<div class="viewer-grid">'+challenge.categories.map(group=>'<article class="viewer-card" style="--category-color:'+colors[group.category]+'"><div class="viewer-category">'+group.category+'</div>'+group.prompts.map(p=>'<div class="viewer-prompt">'+escapeHTML(p.prompt)+'</div><div class="viewer-meta">'+escapeHTML(p.id)+' · '+escapeHTML(p.subcategory)+'</div>').join('<hr>')+'</article>').join('')+'</div>';
    }else{
      const p=current();
      content.innerHTML=p?'<article class="viewer-card" style="--category-color:'+colors[p.category]+'"><div class="viewer-category">'+p.category+'</div><div class="viewer-prompt">'+escapeHTML(p.prompt)+'</div><div class="viewer-meta">'+escapeHTML(p.id)+' · '+escapeHTML(p.subcategory)+'</div></article><div class="viewer-progress">'+(state.layout==="rolling"?(state.cursor+1)+' / '+all.length:'CHALLENGE INGREDIENT')+'</div>':'<p class="viewer-empty">Waiting for a prompt…</p>';
    }
    $("viewer-status").textContent=state?.challenge?state.challenge.categories.length+" categories · "+totalPrompts()+" ingredients":"";
    if(interactive){$("fallback-controls").hidden=false;$("viewer-panel")?.classList.add("interactive");$("fallback-reveal").disabled=!challenge||state.cursor>=all.length-1;$("fallback-back").disabled=!challenge||state.cursor<=0;$("fallback-reroll").disabled=!current();}
  }
  function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function roll(){const challenge=TLC_PROMPT_ENGINE.generateChallenge({promptBank:bank});publish({version:1,layout:state?.layout||"single",challenge,cursor:0,updatedAt:Date.now()});if(!isViewer)$("stream-status").textContent="New challenge published to the viewer."}
  function reveal(delta){if(!state?.challenge)return;const max=totalPrompts()-1;publish({...state,cursor:Math.max(0,Math.min(max,state.cursor+delta)),updatedAt:Date.now()})}
  function reroll(){const p=current();if(!p)return;const group=state.challenge.categories.find(g=>g.category===p.category);const index=group.prompts.findIndex(x=>x.id===p.id);const excludeIds=group.prompts.filter((_,i)=>i!==index).map(x=>x.id);const replacement=TLC_PROMPT_ENGINE.rerollPrompt({promptBank:bank,category:p.category,excludeIds});group.prompts[index]=replacement.prompt;group.promptRolls[index]={die:replacement.die,promptId:replacement.prompt.id};publish({...state,challenge:state.challenge,updatedAt:Date.now()});if(!isViewer)$("stream-status").textContent=p.id+" replaced with "+replacement.prompt.id+"."}
  function reset(){publish({version:1,layout:state?.layout||"single",challenge:null,cursor:0,updatedAt:Date.now()});if(!isViewer)$("stream-status").textContent="Display reset."}
  function setLayout(layout){publish({...state,layout,updatedAt:Date.now()})}
  async function init(){
    const response=await fetch("data/prompts.json");if(!response.ok)throw new Error("Prompt bank could not be loaded.");bank=await response.json();const errors=TLC_PROMPT_ENGINE.validatePromptBank(bank);if(errors.length)throw new Error(errors.join(" "));
    state=readState()||{version:1,layout:"single",challenge:null,cursor:0};if(!["single","grid","rolling"].includes(state.layout))state.layout="single";
    if("BroadcastChannel" in window){channel=new BroadcastChannel(CHANNEL);channel.onmessage=e=>{if(e.data){state=e.data;render()}}}
    window.addEventListener("storage",e=>{if(e.key===KEY){state=readState();render()}});
    if(isViewer){document.body.classList.add("stream-viewer-mode");$("host-panel").hidden=true;$("viewer-panel").hidden=false;$("stream-intro").textContent=interactive?"Interactive OBS fallback · use the controls below the display.":"OBS viewer · display only.";}
    else {$("viewer-panel").hidden=true;$("host-panel").hidden=false;$("stream-intro").textContent="Keep this page open to manage the challenge shown in your OBS Browser Source.";}
    render();
    if(!isViewer){
      $("layout-select").addEventListener("change",e=>setLayout(e.target.value));
      $("stream-roll").addEventListener("click",roll);$("stream-reveal").addEventListener("click",()=>reveal(1));$("stream-back").addEventListener("click",()=>reveal(-1));$("stream-reroll").addEventListener("click",reroll);$("stream-reset").addEventListener("click",reset);
      $("open-viewer").addEventListener("click",()=>window.open(new URL("stream.html?viewer",location.href).href,"_blank","noopener"));
      $("copy-viewer").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("viewer-url").textContent);$("stream-status").textContent="Viewer URL copied."}catch{$("stream-status").textContent="Copy is unavailable in this browser."}});
      $("stream-status").textContent="600 Core prompts loaded. Stream controls are ready.";
    }else if(interactive){
      $("fallback-roll").addEventListener("click",roll);$("fallback-reveal").addEventListener("click",()=>reveal(1));$("fallback-back").addEventListener("click",()=>reveal(-1));$("fallback-reroll").addEventListener("click",reroll);$("fallback-reset").addEventListener("click",reset);
    }
  }
  init().catch(error=>{const target=isViewer?$("viewer-status"):$("stream-status");if(target)target.textContent=error.message});
})();