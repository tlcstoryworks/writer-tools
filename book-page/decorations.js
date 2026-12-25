(() => {
  "use strict";
  const root="decorations/";
  const state={items:[],collections:[],selected:null,images:new Map(),placement:"page-frame",opacity:1};
  const $=id=>document.getElementById(id);
  const fire=()=>document.dispatchEvent(new Event("decoration-change"));
  const collectionName=id=>state.collections.find(c=>c.id===id)?.name||id;
  function draw(ctx,w,h) {
    const item=state.items.find(a=>a.id===state.selected);
    if(!item) return;
    const img=state.images.get(item.id);
    if(!img?.complete||!img.naturalWidth) return;
    const p=state.placement, ratio=img.naturalWidth/img.naturalHeight;
    ctx.save(); ctx.globalAlpha=state.opacity;
    let x=0,y=0,dw=w,dh=h;
    if(p==="page-background") {
      const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
      dw=img.naturalWidth*scale; dh=img.naturalHeight*scale; x=(w-dw)/2; y=(h-dh)/2;
    } else if(p==="page-frame") {
      const maxW=w*.94,maxH=h*.94,scale=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight);
      dw=img.naturalWidth*scale; dh=img.naturalHeight*scale; x=(w-dw)/2; y=(h-dh)/2;
    } else if(p==="top"||p==="bottom") {
      dw=w*.94; dh=dw/ratio; if(dh>h*.28){dh=h*.28;dw=dh*ratio;} x=(w-dw)/2; y=p==="top"?h*.025:h-dh-h*.025;
    } else if(p==="top-left"||p==="top-right"||p==="bottom-left"||p==="bottom-right") {
      dw=w*.27; dh=dw/ratio; if(dh>h*.22){dh=h*.22;dw=dh*ratio;}
      x=p.endsWith("right")?w-dw-w*.025:w*.025; y=p.startsWith("bottom")?h-dh-h*.025:h*.025;
    } else if(p==="chapter-heading") {
      dw=w*.36; dh=dw/ratio; if(dh>h*.14){dh=h*.14;dw=dh*ratio;} x=(w-dw)/2; y=h*.19;
    }
    ctx.drawImage(img,x,y,dw,dh); ctx.restore();
  }
  function render() {
    const grid=$("decoration-grid"), filter=$("decoration-collection");
    if(!grid||!filter) return;
    const current=filter.value||"all";
    grid.replaceChildren();
    const items=state.items.filter(a=>current==="all"||a.collection===current);
    for(const item of items) {
      const button=document.createElement("button");
      button.type="button"; button.className="decoration-card"; button.setAttribute("aria-pressed",String(item.id===state.selected));
      const img=document.createElement("img"); img.src=root+item.file; img.alt=item.alt; img.loading="lazy";
      const name=document.createElement("strong"); name.textContent=item.name;
      const category=document.createElement("small"); category.textContent=collectionName(item.collection);
      button.append(img,name,category);
      button.addEventListener("click",()=>select(item.id));
      grid.append(button);
    }
    $("decoration-count").textContent=state.items.length+" assets";
    const selected=state.items.find(a=>a.id===state.selected);
    $("decoration-credit").innerHTML="";
    if(selected) {
      const title=document.createElement("strong"); title.textContent=selected.name+" · ";
      const link=document.createElement("a"); link.href=selected.itemUrl||selected.sourceUrl; link.target="_blank"; link.rel="noopener noreferrer"; link.textContent=selected.itemUrl?"View original Rawpixel item":"Rawpixel source (item link pending)";
      const detail=document.createElement("div"); detail.textContent=selected.rightsStatus;
      $("decoration-credit").append(title,link,detail);
    } else $("decoration-credit").textContent="Choose an image to see its source and attribution details.";
  }
  function select(id) {
    state.selected=id;
    const item=state.items.find(a=>a.id===id);
    if(item) {
      state.placement=item.suggestedPlacement||"page-frame";
      $("decoration-placement").value=state.placement;
      if(!state.images.has(id)) {
        const img=new Image();
        img.onload=fire; img.onerror=()=>{const note=$("decoration-credit");note.textContent="This artwork could not be loaded. Check that the image file is present in the repository.";};
        img.src=root+item.file; state.images.set(id,img);
      }
    }
    render(); fire();
  }
  async function init() {
    try {
      const response=await fetch(root+"catalog.json");
      if(!response.ok) throw new Error("Catalog unavailable");
      const data=await response.json(); state.items=data.assets||[]; state.collections=data.collections||[];
      const filter=$("decoration-collection");
      for(const collection of state.collections) {
        const option=document.createElement("option"); option.value=collection.id; option.textContent=collection.name; filter.append(option);
      }
      filter.addEventListener("change",render);
      $("decoration-placement").addEventListener("change",e=>{state.placement=e.target.value;fire();});
      $("decoration-opacity").addEventListener("input",e=>{state.opacity=Number(e.target.value)/100;$("decoration-opacity-value").value=e.target.value+"%";fire();});
      $("decoration-clear").addEventListener("click",()=>{state.selected=null;render();fire();});
      render();
    } catch(error) {
      $("decoration-grid").textContent="The decoration catalog couldn't be loaded. Please refresh the page.";
      $("decoration-count").textContent="Unavailable";
    }
  }
  window.DecorationLibrary={draw};
  init();
})();