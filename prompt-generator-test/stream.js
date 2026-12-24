(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const isViewer = params.has("viewer");
  const interactive = isViewer && params.get("control") === "1";
  const KEY = "tlc-prompt-stream-state-v1";
  const CHANNEL = "tlc-prompt-stream-v1";
  const colors = {WHO:"var(--pg-who)",WHAT:"var(--pg-what)",WHEN:"var(--pg-when)",WHERE:"var(--pg-where)",WHY:"var(--pg-why)",HOW:"var(--pg-how)"};
  const Event = window.TLC_STREAM_EVENT;
  const PROMPT_TYPES = {
    character:{label:"Character spark",categories:["WHO","WHY","HOW"],description:"A person, their motivation, and the way they act."},
    setting:{label:"Setting spark",categories:["WHERE","WHEN","WHAT"],description:"A place, a moment, and something that belongs there."},
    conflict:{label:"Conflict spark",categories:["WHO","WHAT","WHY","HOW"],description:"A character, a problem, a motive, and a method."},
    mystery:{label:"Mystery / discovery",categories:["WHAT","WHERE","WHY","WHEN"],description:"A clue or discovery, its location, and the questions around it."},
    relationship:{label:"Relationship spark",categories:["WHO","WHY","WHEN"],description:"People, connections, and what brings them together or pulls them apart."},
    scene:{label:"Scene starter",categories:["WHO","WHAT","WHEN","WHERE"],description:"A ready-to-write scene foundation."},
    full:{label:"Full story mix",categories:[],description:"The original random 2–6 category dice roll, unchanged."},
    custom:{label:"Custom mix",categories:[],description:"Choose any combination of ingredients yourself."}
  };
  const DEFAULT_COUNTS={WHO:1,WHAT:1,WHEN:1,WHERE:1,WHY:1,HOW:1};
  let bank = null, state = null, channel = null, tickHandle = null;

  function readState(){try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch{return null}}
  function normalize(next){
    const eventState=Event.normalizeState(next);
    return {...next,...eventState};
  }
  function publish(next){
    state=normalize(next);
    localStorage.setItem(KEY,JSON.stringify(state));
    if(channel)channel.postMessage(state);
    render();
  }
  function defaultPromptConfig(){return {type:"full",categories:["WHO","WHAT","WHEN","WHERE","WHY","HOW"],counts:{...DEFAULT_COUNTS}}}
  function promptConfig(){return {...defaultPromptConfig(),...(state.promptConfig||{}),counts:{...DEFAULT_COUNTS,...(state.promptConfig?.counts||{})}}}
  function pickerMarkup(){
    const cfg=promptConfig();
    const typeOptions=Object.entries(PROMPT_TYPES).map(([id,type])=>'<option value="'+id+'"'+(cfg.type===id?' selected':'')+'>'+type.label+'</option>').join("");
    const categories=TLC_PROMPT_ENGINE.CATEGORY_ORDER.map(cat=>'<label class="picker-category"><input type="checkbox" data-picker-category="'+cat+'" '+(cfg.categories.includes(cat)?'checked':'')+'><strong>'+cat+'</strong><span class="picker-count">× <select aria-label="'+cat+' prompt count" data-picker-count="'+cat+'">'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(Number(cfg.counts[cat])===n?' selected':'')+'>'+n+'</option>').join("")+'</select></span></label>').join("");
    const description=PROMPT_TYPES[cfg.type]?.description||PROMPT_TYPES.custom.description;
    return '<label class="picker-type-label">Prompt type<select data-picker-type>'+typeOptions+'</select></label><p class="picker-description" data-picker-description>'+description+'</p><fieldset class="picker-categories" aria-label="Choose ingredient categories">'+categories+'</fieldset>';
  }
  function renderPicker(){
    for(const id of ["prompt-picker-host","prompt-picker-viewer"]){
      const target=$(id);if(!target)continue;
      if(!target.dataset.ready){target.innerHTML=pickerMarkup();target.dataset.ready="true";}
      const cfg=promptConfig();
      const type=target.querySelector("[data-picker-type]");
      if(type&&document.activeElement!==type)type.value=cfg.type;
      const desc=target.querySelector("[data-picker-description]");if(desc)desc.textContent=PROMPT_TYPES[cfg.type]?.description||PROMPT_TYPES.custom.description;
      target.querySelectorAll("[data-picker-category]").forEach(input=>{if(document.activeElement!==input)input.checked=cfg.categories.includes(input.dataset.pickerCategory)});
      target.querySelectorAll("[data-picker-count]").forEach(select=>{if(document.activeElement!==select)select.value=String(cfg.counts[select.dataset.pickerCount]||1)});
    }
  }
  function attachPicker(targetId){
    const target=$(targetId);if(!target)return;
    target.addEventListener("change",event=>{
      const cfg=promptConfig();const el=event.target;
      if(el.matches("[data-picker-type]")){
        cfg.type=el.value;
        if(el.value==="full"){cfg.categories=[...TLC_PROMPT_ENGINE.CATEGORY_ORDER]}
        else if(el.value!=="custom"){cfg.categories=[...PROMPT_TYPES[el.value].categories]}
      }else if(el.matches("[data-picker-category]")){
        cfg.categories=cfg.categories.filter(c=>c!==el.dataset.pickerCategory);
        if(el.checked)cfg.categories.push(el.dataset.pickerCategory);
        cfg.categories=TLC_PROMPT_ENGINE.CATEGORY_ORDER.filter(c=>cfg.categories.includes(c));
        cfg.type="custom";
      }else if(el.matches("[data-picker-count]")){
        cfg.counts[el.dataset.pickerCount]=Number(el.value);
        if(cfg.type==="full")cfg.type="custom";
      }
      publish({...state,promptConfig:cfg,updatedAt:Date.now()});
    });
  }
  function generateConfiguredChallenge(){
    const cfg=promptConfig();
    if(cfg.type==="full")return {...TLC_PROMPT_ENGINE.generateChallenge({promptBank:bank}),promptType:"full",promptTypeLabel:"Full story mix"};
    if(!cfg.categories.length){$("stream-status")&&($("stream-status").textContent="Choose at least one ingredient category.");return null;}
    const categories=cfg.categories.map(category=>{
      const count=Math.max(1,Math.min(4,Number(cfg.counts[category])||1));
      const entries=bank.categories[category];const prompts=[];const promptRolls=[];
      for(let i=0;i<count;i++){
        const die=TLC_PROMPT_ENGINE.rollDie(100);const prompt=entries[die-1];
        prompts.push({...prompt,kept:false,locked:false});promptRolls.push({die,promptId:prompt.id});
      }
      return {category,countRoll:count,count,prompts,promptRolls};
    });
    return {schemaVersion:1,generatedAt:new Date().toISOString(),method:"picker",promptType:cfg.type,promptTypeLabel:PROMPT_TYPES[cfg.type]?.label||"Custom mix",categoryCount:categories.length,selectedCategories:[...cfg.categories],categories};
  }
  function totalPrompts(){return state?.challenge?.categories?.reduce((n,g)=>n+g.prompts.length,0)||0}
  function flattened(){return (state?.challenge?.categories||[]).flatMap(g=>g.prompts.map(p=>({...p,category:g.category})))}
  function current(){const all=flattened();return all[Math.min(state?.cursor||0,Math.max(0,all.length-1))]||null}
  function renderTimer(){
    const left=Event.remainingMs(state.timer);
    if(!isViewer){
      $("host-timer").textContent=Event.formatTime(left);
      $("timer-state").textContent=state.timer.running?"In progress":left===0?"Sprint complete":left<state.timer.durationMs?"Paused":"Ready to begin";
      $("timer-start").disabled=state.timer.running;
      $("timer-pause").disabled=!state.timer.running;
    }else{
      $("viewer-timer").textContent=Event.formatTime(left);
      $("viewer-event-title").textContent=state.event.title||"TLC Storyworks Writing Session";
      $("viewer-round").textContent=state.event.roundLabel||"Round 1";
      $("event-overlay").classList.toggle("is-running",state.timer.running);
      $("event-overlay").classList.toggle("is-finished",left===0);
    }
  }
  function render(){
    renderTimer();
    renderPicker();
    if(!isViewer){
      $("layout-select").value=state?.layout||"single";
      if(document.activeElement!==$("event-title"))$("event-title").value=state.event.title;
      if(document.activeElement!==$("round-label"))$("round-label").value=state.event.roundLabel;
      const url=new URL("stream.html",location.href);url.search="viewer";$("viewer-url").textContent=url.href;
      const fallback=new URL("stream.html",location.href);fallback.search="";fallback.searchParams.set("viewer","");fallback.searchParams.set("control","1");$("fallback-url").textContent=fallback.href;$("fallback-link").href=fallback.href;
      $("stream-reveal").disabled=!state?.challenge||state.cursor>=totalPrompts()-1;
      $("stream-back").disabled=!state?.challenge||state.cursor<=0;
      $("stream-reroll").disabled=!current();
      return;
    }
    const content=$("viewer-content");const challenge=state?.challenge;const all=flattened();
    if(!challenge||!all.length){content.innerHTML='<p class="viewer-empty">Waiting for the host to roll a challenge…</p>';}
    else if(state.layout==="grid"){
      content.innerHTML=(challenge.promptTypeLabel?'<div class="viewer-progress">'+escapeHTML(challenge.promptTypeLabel.toUpperCase())+'</div>':'')+'<div class="viewer-grid">'+challenge.categories.map(group=>'<article class="viewer-card" style="--category-color:'+colors[group.category]+'"><div class="viewer-category">'+group.category+'</div>'+group.prompts.map(p=>'<div class="viewer-prompt">'+escapeHTML(p.prompt)+'</div><div class="viewer-meta">'+escapeHTML(p.id)+' · '+escapeHTML(p.subcategory)+'</div>').join('<hr>')+'</article>').join('')+'</div>';
    }else{
      const p=current();
      content.innerHTML=(challenge.promptTypeLabel?'<div class="viewer-progress">'+escapeHTML(challenge.promptTypeLabel.toUpperCase())+'</div>':'')+(p?'<article class="viewer-card" style="--category-color:'+colors[p.category]+'"><div class="viewer-category">'+p.category+'</div><div class="viewer-prompt">'+escapeHTML(p.prompt)+'</div><div class="viewer-meta">'+escapeHTML(p.id)+' · '+escapeHTML(p.subcategory)+'</div></article><div class="viewer-progress">'+(state.layout==="rolling"?(state.cursor+1)+' / '+all.length:'CHALLENGE INGREDIENT')+'</div>':'<p class="viewer-empty">Waiting for a prompt…</p>');
    }
    $("viewer-status").textContent=state?.challenge?state.challenge.categories.length+" categories · "+totalPrompts()+" ingredients":"";
    if(interactive){
      $("fallback-controls").hidden=false;$("viewer-panel").classList.add("interactive");
      $("fallback-reveal").disabled=!challenge||state.cursor>=all.length-1;
      $("fallback-back").disabled=!challenge||state.cursor<=0;
      $("fallback-reroll").disabled=!current();
    }
  }
  function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  function roll(){const challenge=generateConfiguredChallenge();if(!challenge)return;publish({...state,challenge,cursor:0,updatedAt:Date.now()});if(!isViewer)$("stream-status").textContent="New "+(challenge.promptTypeLabel||"Full story mix")+" challenge published to the viewer."}
  function reveal(delta){if(!state?.challenge)return;const max=totalPrompts()-1;publish({...state,cursor:Math.max(0,Math.min(max,state.cursor+delta)),updatedAt:Date.now()})}
  function reroll(){
    const p=current();if(!p)return;
    const group=state.challenge.categories.find(g=>g.category===p.category);
    const index=group.prompts.findIndex(x=>x.id===p.id);
    const excludeIds=group.prompts.filter((_,i)=>i!==index).map(x=>x.id);
    const replacement=TLC_PROMPT_ENGINE.rerollPrompt({promptBank:bank,category:p.category,excludeIds});
    group.prompts[index]=replacement.prompt;group.promptRolls[index]={die:replacement.die,promptId:replacement.prompt.id};
    publish({...state,challenge:state.challenge,updatedAt:Date.now()});
    if(!isViewer)$("stream-status").textContent=p.id+" replaced with "+replacement.prompt.id+".";
  }
  function reset(){publish({...state,challenge:null,cursor:0,updatedAt:Date.now()});if(!isViewer)$("stream-status").textContent="Display reset."}
  function setLayout(layout){publish({...state,layout,updatedAt:Date.now()})}
  function updateEventField(field,value){
    publish({...state,event:{...state.event,[field]:value},updatedAt:Date.now()});
  }
  function selectedDuration(){
    const preset=$("timer-preset").value;
    const minutes=preset==="custom"?Number($("custom-duration").value):Number(preset);
    return Event.clampDuration(minutes*60_000);
  }
  function applyDuration(){
    const durationMs=selectedDuration();
    publish({...state,timer:Event.resetTimer(state.timer,durationMs),updatedAt:Date.now()});
    $("event-status").textContent="Sprint duration set to "+Event.formatTime(durationMs)+".";
  }
  function startTimer(){
    publish({...state,timer:Event.startTimer(state.timer),updatedAt:Date.now()});
    $("event-status").textContent="Writing sprint started. Happy writing!";
  }
  function pauseTimer(){
    publish({...state,timer:Event.pauseTimer(state.timer),updatedAt:Date.now()});
    $("event-status").textContent="Sprint paused.";
  }
  function resetTimer(){
    publish({...state,timer:Event.resetTimer(state.timer),updatedAt:Date.now()});
    $("event-status").textContent="Sprint timer reset.";
  }
  function startRound(){
    const event={...state.event,title:$("event-title").value.trim()||"TLC Storyworks Writing Session",roundLabel:$("round-label").value.trim()||"Round 1"};
    const next=Event.startRound({...state,event});
    publish({...state,...next,updatedAt:Date.now()});
    $("event-status").textContent=event.roundLabel+" is live.";
  }
  function nextRound(){
    const next=Event.nextRound(state);
    publish({...state,...next,updatedAt:Date.now()});
    $("event-status").textContent=next.event.roundLabel+" is live. Fresh sprint timer started.";
  }
  function endEvent(){
    publish({...state,...Event.endEvent(state),updatedAt:Date.now()});
    $("event-status").textContent="Event ended. The timer is paused and the display is preserved.";
  }
  function tick(){
    if(!state?.timer?.running){renderTimer();return;}
    if(Event.remainingMs(state.timer)===0&&!isViewer){
      publish({...state,timer:{...state.timer,remainingMs:0,running:false,endsAt:null},updatedAt:Date.now()});
      $("event-status").textContent="Time is up! Your writing sprint is complete.";
    }else renderTimer();
  }
  async function init(){
    const response=await fetch("data/prompts.json");
    if(!response.ok)throw new Error("Prompt bank could not be loaded.");
    bank=await response.json();
    const errors=TLC_PROMPT_ENGINE.validatePromptBank(bank);
    if(errors.length)throw new Error(errors.join(" "));
    state=normalize(readState()||{version:1,layout:"single",challenge:null,cursor:0});
    if(!state.promptConfig)state.promptConfig=defaultPromptConfig();
    if(!["single","grid","rolling"].includes(state.layout))state.layout="single";
    if("BroadcastChannel" in window){channel=new BroadcastChannel(CHANNEL);channel.onmessage=e=>{if(e.data){state=normalize(e.data);render()}}}
    window.addEventListener("storage",e=>{if(e.key===KEY){state=normalize(readState()||{});render()}});
    if(isViewer){
      document.body.classList.add("stream-viewer-mode");$("host-panel").hidden=true;$("viewer-panel").hidden=false;
      $("stream-intro").textContent=interactive?"Interactive OBS fallback · use the controls below the display.":"OBS viewer · display only.";
    }else{
      $("viewer-panel").hidden=true;$("host-panel").hidden=false;
      $("stream-intro").textContent="Keep this page open to manage prompts, event rounds, and your writing sprint timer.";
    }
    render();
    if(!isViewer){
      attachPicker("prompt-picker-host");
      $("layout-select").addEventListener("change",e=>setLayout(e.target.value));
      $("stream-roll").addEventListener("click",roll);$("stream-reveal").addEventListener("click",()=>reveal(1));$("stream-back").addEventListener("click",()=>reveal(-1));$("stream-reroll").addEventListener("click",reroll);$("stream-reset").addEventListener("click",reset);
      $("open-viewer").addEventListener("click",()=>window.open(new URL("stream.html?viewer",location.href).href,"_blank","noopener"));
      $("copy-viewer").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("viewer-url").textContent);$("stream-status").textContent="Viewer URL copied."}catch{$("stream-status").textContent="Copy is unavailable in this browser."}});
      $("event-title").addEventListener("change",e=>updateEventField("title",e.target.value.trim()||"TLC Storyworks Writing Session"));
      $("round-label").addEventListener("change",e=>updateEventField("roundLabel",e.target.value.trim()||"Round 1"));
      $("start-round").addEventListener("click",startRound);$("next-round").addEventListener("click",nextRound);$("end-event").addEventListener("click",endEvent);
      $("timer-preset").addEventListener("change",()=>{$("custom-duration-wrap").hidden=$("timer-preset").value!=="custom"});
      $("apply-duration").addEventListener("click",applyDuration);$("timer-start").addEventListener("click",startTimer);$("timer-pause").addEventListener("click",pauseTimer);$("timer-reset").addEventListener("click",resetTimer);
      $("stream-status").textContent="600 Core prompts loaded. Prompt picker, stream, and event controls are ready.";
      $("event-status").textContent=state.event.active?"Session active · "+state.event.roundLabel:"Set up a round, then start the timer when everyone is ready.";
    }else if(interactive){
      attachPicker("prompt-picker-viewer");
      $("fallback-roll").addEventListener("click",roll);$("fallback-reveal").addEventListener("click",()=>reveal(1));$("fallback-back").addEventListener("click",()=>reveal(-1));$("fallback-reroll").addEventListener("click",reroll);$("fallback-reset").addEventListener("click",reset);
    }
    tickHandle=window.setInterval(tick,250);
  }
  window.addEventListener("beforeunload",()=>{if(tickHandle)window.clearInterval(tickHandle);if(channel)channel.close()});
  init().catch(error=>{const target=isViewer?$("viewer-status"):$("stream-status");if(target)target.textContent=error.message});
})();
