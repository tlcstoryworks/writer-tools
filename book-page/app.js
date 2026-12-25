(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const canvas = $("page-canvas");
  const ctx = canvas.getContext("2d");
  const STORAGE_KEY = "tlc-storyworks-book-page-settings-v2";
  const DEFAULTS = {
    design:"classic", style:"neutral", paper:"#f8f5ee", ink:"#292724",
    font:"Georgia", fontSize:27, lineHeight:1.55, align:"left", margin:11, topPadding:10.5, bottomPadding:8.5,
    paragraphSpace:1.0, pageNumber:"none", pageNumberText:"1",
    divider:"none", creditDivider:"line", artwork:"none", artworkOpacity:30, artworkFit:"cover", artworkPlacement:"background"
  };
  const controlIds = Object.keys(DEFAULTS);
  const styles = {
    neutral:{paper:"#f8f5ee",ink:"#292724"},
    classic:{paper:"#f4ecd9",ink:"#30291f"},
    classicPulp:{paper:"#ead9b8",ink:"#493326"},
    modern:{paper:"#ffffff",ink:"#202020"},
    modernSlate:{paper:"#eef1f3",ink:"#34404b"},
    dark:{paper:"#211f25",ink:"#f1e9df"},
    gothicNocturne:{paper:"#211c27",ink:"#e9dfd0"},
    gothicCathedral:{paper:"#292630",ink:"#e9e0d1"},
    romanceIvory:{paper:"#f4e9df",ink:"#744b55"},
    romanceRose:{paper:"#f2dfe1",ink:"#71394f"},
    mysteryParchment:{paper:"#eee4cf",ink:"#26364a"},
    mysteryNoir:{paper:"#202a35",ink:"#f2eadb"},
    horrorCrimson:{paper:"#281d22",ink:"#f0d9d4"},
    horrorSepia:{paper:"#e8d8c3",ink:"#4a2028"},
    sciFiNebula:{paper:"#17243a",ink:"#d8f4f2"},
    sciFiConsole:{paper:"#e3f2f0",ink:"#123c43"}
  };

  const ARTWORKS = {
    "moonlit-cemetery":"Hpn6oV28iHkOqqCIQ10F--0--3u79M.jpg",
    "enchanted-city":"WAkZaYEmE4zHkMvjeCVJ--1--R1VGY.jpg",
    "enchanted-forest":"WAkZaYEmE4zHkMvjeCVJ--2--QLJEU.jpg",
    "rainy-city":"Zvn3ekgGQq5Y6qJ1Qs6E--0--ZhjCK.jpg",

    "hall-glow":"218Zm7K0JmjvQdIjDUSp--1--KXDZH.jpg",
    "gothic-castle":"218Zm7K0JmjvQdIjDUSp--9--XAF86.jpg",
    "autumn-river":"HAxGIh11aRm6ObJcIt7A--2--z5ql2.jpg",
    "autumn-bridge":"HAxGIh11aRm6ObJcIt7A--9--bngbd.jpg",
    "mountain-falls":"kaJ4jPkVS9Y20H1baALJ--1--C9K9H.jpg",
    "cascading-falls":"kaJ4jPkVS9Y20H1baALJ--8--7QCZU.jpg",
    "highland-falls":"kaJ4jPkVS9Y20H1baALJ--9--ND60Y.jpg",
    "misty-stream":"lr1Okk41XlFFudobqoda--1--Z9K0C.jpg",
    "forest-pond":"lr1Okk41XlFFudobqoda--4--QLDXM.jpg",
    "castle-lake":"lr1Okk41XlFFudobqoda--5--KIOGN.jpg",
    "lily-pond":"lr1Okk41XlFFudobqoda--6--2VT01.jpg",
    "forest-portal":"lr1Okk41XlFFudobqoda--7--HAPPM.jpg",
    "pastel-lake":"lr1Okk41XlFFudobqoda--8--XSQ7B.jpg",

    "castle-sky":"bXinTqKEKKAyHxAwDcZw.jpg",
    "castle-valley":"eM7H5fardtKOZ3MvaVy3--0--tzeSZ.jpg",
    "autumn-woodland":"gpo34TQ8VlULPMS2SwLu--4--2F95Q.jpg",
    "violet-valley":"lzUPksaxD9XjsNEgwAT0--0--ra6MR.jpg",
    "ancient-temple":"qIjlqAOASoJxcNru7tWx--0--pVijO.jpg",
    "fantasy-bakery":"qYitJP7iG5BWltkAYibE--2--qcqar.jpg",
    "sailing-dawn":"zA3pTGtCgjFEPmf8wCXS--1--JBA2F.jpg",
    "golden-harbor":"zA3pTGtCgjFEPmf8wCXS--2--MELLR.jpg",
    "open-sea":"zA3pTGtCgjFEPmf8wCXS--4--UQ8TC.jpg"
  };
  const artworkCache = {};
  let settings = loadSettings();
  let lastLayout = null;

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved && typeof saved === "object" ? {...DEFAULTS,...saved} : {...DEFAULTS};
    } catch { return {...DEFAULTS}; }
  }
  function saveSettings() {
    try {
      const safe = {...settings};
      localStorage.setItem(STORAGE_KEY,JSON.stringify(safe));
    } catch {}
  }
  function colorLuminance(hex) {
    const rgb=hex.match(/[0-9a-f]{2}/gi);
    if(!rgb || rgb.length<3) return 0;
    const channels=rgb.slice(0,3).map(part=>{
      const value=parseInt(part,16)/255;
      return value<=.04045 ? value/12.92 : Math.pow((value+.055)/1.055,2.4);
    });
    return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
  }
  function contrastRatio(a,b) {
    const first=colorLuminance(a), second=colorLuminance(b);
    return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);
  }
  function ensureReadableContrast() {
    if(contrastRatio(settings.paper,settings.ink)>=4.5) return;
    const blackRatio=contrastRatio(settings.paper,"#000000");
    const whiteRatio=contrastRatio(settings.paper,"#ffffff");
    settings.ink=blackRatio>=whiteRatio ? "#000000" : "#ffffff";
    $("ink").value=settings.ink;
  }
  function readControls(changedId) {
    settings = {
      design:$("design").value, style:$("style").value,
      paper:$("paper").value, ink:$("ink").value, font:$("font").value,
      fontSize:Number($("font-size").value), lineHeight:Number($("line-height").value),
      align:$("align").value, margin:Number($("margin").value),
      topPadding:Number($("top-padding").value), bottomPadding:Number($("bottom-padding").value),
      paragraphSpace:Number($("paragraph-space").value),
      pageNumber:$("page-number").value, pageNumberText:$("page-number-text").value.trim(),
      divider:$("divider").value, creditDivider:$("credit-divider").value,
      artwork:$("artwork").value, artworkOpacity:Number($("artwork-opacity").value), artworkFit:$("artwork-fit").value, artworkPlacement:$("artwork-placement").value
    };
    ensureReadableContrast();
    updateOutputs();
    saveSettings();
  }
  function updateOutputs() {
    $("paper-value").value=settings.paper;
    $("ink-value").value=settings.ink;
    $("font-size-value").value=settings.fontSize+" px";
    $("line-height-value").value=settings.lineHeight.toFixed(2).replace(/0$/,"")+"×";
    $("margin-value").value=settings.margin+"%";
    $("paragraph-space-value").value=settings.paragraphSpace.toFixed(1)+"×";
    $("artwork-opacity-value").value=settings.artworkOpacity+"%";
  }
  function applySettingsToControls() {
    for (const id of controlIds) {
      const el=$(id.replace(/[A-Z]/g,m=>"-"+m.toLowerCase()));
      if (el) el.value=settings[id];
    }
    updateOutputs();
  }
  function setStylePreset(name) {
    if (!styles[name]) return;
    settings.style=name;
    settings.paper=styles[name].paper;
    settings.ink=styles[name].ink;
    $("style").value=name;
    $("paper").value=settings.paper;
    $("ink").value=settings.ink;
    updateOutputs();
  }
  function dimensions() {
    return {width:1800,height:1800};
  }


  function renderArtworkGallery() {
    const gallery=$("artwork-gallery");
    const select=$("artwork");
    if(!gallery || !select) return;
    gallery.replaceChildren();
    const noneSection=document.createElement("section");
    noneSection.className="artwork-gallery-group";
    const noneGrid=document.createElement("div");
    noneGrid.className="artwork-thumb-grid";
    const noneButton=document.createElement("button");
    noneButton.type="button";
    noneButton.className="artwork-thumb";
    noneButton.dataset.artwork="none";
    noneButton.setAttribute("aria-pressed",String(select.value==="none"));
    noneButton.setAttribute("aria-label","Choose no artwork");
    const nonePreview=document.createElement("span");
    nonePreview.className="artwork-none-preview";
    nonePreview.textContent="No background";
    const noneName=document.createElement("span");
    noneName.textContent="No artwork";
    noneButton.append(nonePreview,noneName);
    noneGrid.appendChild(noneButton);
    noneSection.appendChild(noneGrid);
    gallery.appendChild(noneSection);
    for(const group of select.querySelectorAll("optgroup")) {
      const section=document.createElement("section");
      section.className="artwork-gallery-group";
      const heading=document.createElement("h4");
      heading.textContent=group.label;
      section.appendChild(heading);
      const grid=document.createElement("div");
      grid.className="artwork-thumb-grid";
      for(const option of group.querySelectorAll("option")) {
        const id=option.value;
        if(!ARTWORKS[id]) continue;
        const button=document.createElement("button");
        button.type="button";
        button.className="artwork-thumb";
        button.dataset.artwork=id;
        button.setAttribute("aria-pressed",String(select.value===id));
        button.setAttribute("aria-label","Choose "+option.textContent);
        const img=document.createElement("img");
        img.src="decorations/assets/general/"+ARTWORKS[id];
        img.alt="";
        img.loading="lazy";
        img.decoding="async";
        const name=document.createElement("span");
        name.textContent=option.textContent;
        button.append(img,name);
        grid.appendChild(button);
      }
      section.appendChild(grid);
      gallery.appendChild(section);
    }
  }
  function updateArtworkGallerySelection() {
    const selected=$("artwork").value;
    document.querySelectorAll(".artwork-thumb").forEach(button=>{
      const active=button.dataset.artwork===selected;
      button.classList.toggle("selected",active);
      button.setAttribute("aria-pressed",String(active));
    });
  }
  function getArtwork(id) {
    if (!ARTWORKS[id]) return null;
    if (!artworkCache[id]) {
      const img = new Image();
      artworkCache[id] = { image:img, failed:false };
      img.onload = () => renderPage();
      img.onerror = () => { artworkCache[id].failed=true; renderPage(); };
      img.src = "decorations/assets/general/" + ARTWORKS[id];
    }
    return artworkCache[id];
  }
  function drawArtworkBackground(width,height) {
    ctx.fillStyle=settings.paper;
    ctx.fillRect(0,0,width,height);
    if (!settings.artwork || settings.artwork==="none") return;
    const entry=getArtwork(settings.artwork);
    if (!entry || entry.failed || !entry.image.complete || !entry.image.naturalWidth) return;
    const img=entry.image;
    const placement=settings.artworkPlacement || "background";
    const regionHeight=placement==="background" ? height : Math.round(height*.22);
    const regionY=placement==="bottom" ? height-regionHeight : 0;
    const scale=settings.artworkFit==="contain"
      ? Math.min(width/img.naturalWidth,regionHeight/img.naturalHeight)
      : Math.max(width/img.naturalWidth,regionHeight/img.naturalHeight);
    const drawWidth=img.naturalWidth*scale;
    const drawHeight=img.naturalHeight*scale;
    ctx.save();
    ctx.beginPath(); ctx.rect(0,regionY,width,regionHeight); ctx.clip();
    ctx.drawImage(img,(width-drawWidth)/2,regionY+(regionHeight-drawHeight)/2,drawWidth,drawHeight);
    ctx.globalAlpha=1-(settings.artworkOpacity/100);
    ctx.fillStyle=settings.paper;
    ctx.fillRect(0,regionY,width,regionHeight);
    ctx.restore();
  }
  function drawDesignFrame(width,height,margin) {
    const design=settings.design || "classic";
    const inset=Math.max(34,Math.min(width,height)*.035);
    ctx.save();
    ctx.strokeStyle=settings.ink;
    ctx.fillStyle=settings.ink;
    ctx.lineCap="round";
    ctx.lineJoin="round";
    if(design==="classic") {
      ctx.globalAlpha=.38; ctx.lineWidth=2;
      ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
      ctx.globalAlpha=.7; ctx.lineWidth=3;
      const corner=38;
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        const x=sx===1?inset:width-inset, y=sy===1?inset:height-inset;
        ctx.beginPath(); ctx.moveTo(x+sx*corner,y); ctx.lineTo(x,y); ctx.lineTo(x,y+sy*corner); ctx.stroke();
        ctx.beginPath(); ctx.arc(x+sx*12,y+sy*12,3,0,Math.PI*2); ctx.fill();
      }
    } else if(design==="modern") {
      ctx.globalAlpha=.5; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(margin,height*.075); ctx.lineTo(width-margin,height*.075); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(margin,height*.925); ctx.lineTo(width-margin,height*.925); ctx.stroke();
      ctx.globalAlpha=.22; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(margin+28,height*.075+12); ctx.lineTo(width-margin-28,height*.075+12); ctx.stroke();
    } else if(design==="gothic") {
      ctx.globalAlpha=.65; ctx.lineWidth=3;
      ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
      ctx.globalAlpha=.35; ctx.lineWidth=1.5;
      ctx.strokeRect(inset+13,inset+13,width-(inset+13)*2,height-(inset+13)*2);
      ctx.globalAlpha=.85;
      const size=17;
      for(const x of [inset+13,width-inset-13]) for(const y of [inset+13,height-inset-13]) {
        ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4);
        ctx.fillRect(-size/2,-size/2,size,size); ctx.restore();
      }
      ctx.globalAlpha=.55; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(width/2-75,inset+27); ctx.lineTo(width/2+75,inset+27); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(width/2-75,height-inset-27); ctx.lineTo(width/2+75,height-inset-27); ctx.stroke();
    } else if(design==="botanical") {
      ctx.globalAlpha=.58; ctx.lineWidth=2;
      ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
      // Botanical corners use a mix of drawn vines and ornamental Unicode dingbats.
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        const x=sx===1?inset:width-inset, y=sy===1?inset:height-inset;
        ctx.save(); ctx.translate(x,y); ctx.scale(sx,sy);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(12,38,46,45,78,92); ctx.stroke();
        for(let i=0;i<4;i++) {
          const lx=15+i*16, ly=20+i*17;
          ctx.beginPath(); ctx.ellipse(lx,ly,7,15,.65,0,Math.PI*2); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(lx+17,ly+8,7,15,-.65,0,Math.PI*2); ctx.stroke();
        }
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.font="30px Georgia"; ctx.globalAlpha=.85; ctx.fillText("❧",48,12);
        ctx.font="24px Georgia"; ctx.fillText("✿",76,61);
        ctx.font="20px Georgia"; ctx.fillText("❦",20,76);
        ctx.restore();
      }
      ctx.globalAlpha=.55; ctx.textAlign="center";
      ctx.font="28px Georgia"; ctx.fillText("❧   ❦   ❧",width/2,inset+31);
      ctx.fillText("❧   ❦   ❧",width/2,height-inset-18);
    } else if(design==="mystery") {
      // Restrained clue-board geometry: double rules, bracketed corners, and diamond markers.
      ctx.globalAlpha=.58; ctx.lineWidth=2;
      ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
      ctx.globalAlpha=.32; ctx.lineWidth=1;
      ctx.strokeRect(inset+12,inset+12,width-(inset+12)*2,height-(inset+12)*2);
      ctx.globalAlpha=.8; ctx.lineWidth=3;
      const len=54;
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        const x=sx===1?inset+25:width-inset-25, y=sy===1?inset+25:height-inset-25;
        ctx.beginPath(); ctx.moveTo(x+sx*len,y); ctx.lineTo(x,y); ctx.lineTo(x,y+sy*len); ctx.stroke();
        ctx.save(); ctx.translate(x-sx*8,y-sy*8); ctx.rotate(Math.PI/4); ctx.fillRect(-5,-5,10,10); ctx.restore();
      }
      ctx.globalAlpha=.7; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(width*.38,inset+28); ctx.lineTo(width*.62,inset+28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(width*.38,height-inset-28); ctx.lineTo(width*.62,height-inset-28); ctx.stroke();
      ctx.font="18px Georgia"; ctx.textAlign="center"; ctx.fillText("◆",width/2,inset+34);
    } else if(design==="horror") {
      // A shadowed, thorn-edged frame with a small crescent-moon crest.
      ctx.globalAlpha=.72; ctx.lineWidth=3;
      ctx.strokeRect(inset,inset,width-inset*2,height-inset*2);
      ctx.globalAlpha=.35; ctx.lineWidth=1.5;
      ctx.strokeRect(inset+17,inset+17,width-(inset+17)*2,height-(inset+17)*2);
      ctx.globalAlpha=.7; ctx.lineWidth=2;
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        const x=sx===1?inset+18:width-inset-18, y=sy===1?inset+18:height-inset-18;
        ctx.save(); ctx.translate(x,y); ctx.scale(sx,sy);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(42,26); ctx.lineTo(66,15);
        ctx.moveTo(31,19); ctx.lineTo(25,2); ctx.moveTo(48,23); ctx.lineTo(57,42);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(68,15,5,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha=.9; ctx.beginPath();
      ctx.arc(width/2,inset+30,15,.25,Math.PI*1.8); ctx.stroke();
      ctx.globalAlpha=.5; ctx.font="18px Georgia"; ctx.textAlign="center";
      ctx.fillText("✦",width/2-30,inset+36); ctx.fillText("✦",width/2+30,inset+36);
    } else if(design==="sci-fi") {
      // Clean orbital geometry and circuit-like corner traces.
      ctx.globalAlpha=.48; ctx.lineWidth=2;
      ctx.setLineDash([12,9]); ctx.strokeRect(inset,inset,width-inset*2,height-inset*2); ctx.setLineDash([]);
      ctx.globalAlpha=.78; ctx.lineWidth=3;
      for(const sx of [1,-1]) for(const sy of [1,-1]) {
        const x=sx===1?inset+18:width-inset-18, y=sy===1?inset+18:height-inset-18;
        ctx.save(); ctx.translate(x,y); ctx.scale(sx,sy);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,52); ctx.lineTo(42,52); ctx.lineTo(42,78);
        ctx.moveTo(0,26); ctx.lineTo(20,26); ctx.stroke();
        ctx.beginPath(); ctx.arc(42,82,5,0,Math.PI*2); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha=.55; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(width/2,inset+28,22,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.arc(width/2,inset+28,10,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(width/2-65,inset+28); ctx.lineTo(width/2-28,inset+28);
      ctx.moveTo(width/2+28,inset+28); ctx.lineTo(width/2+65,inset+28); ctx.stroke();
    }
    ctx.restore();
  }
  function drawChapterTreatment(firstBaseline,center,contentWidth) {
    const design=settings.design || "classic";
    const y=firstBaseline-settings.fontSize*.9;
    ctx.save(); ctx.strokeStyle=settings.ink; ctx.fillStyle=settings.ink;
    if(design==="classic") {
      ctx.globalAlpha=.7; ctx.font="22px Georgia"; ctx.textAlign="center";
      ctx.fillText("✦",center,y-8);
    } else if(design==="modern") {
      ctx.globalAlpha=.42; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(center-48,y-5); ctx.lineTo(center+48,y-5); ctx.stroke();
    } else if(design==="gothic") {
      ctx.globalAlpha=.85; ctx.font="30px Georgia"; ctx.textAlign="center";
      ctx.fillText("✧",center,y-8);
    } else if(design==="botanical") {
      ctx.globalAlpha=.9; ctx.font="34px Georgia"; ctx.textAlign="center";
      ctx.fillText("❧  ✿  ❦  ✿  ❧",center,y-7);
    } else if(design==="mystery") {
      ctx.globalAlpha=.78; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(center-74,y-8); ctx.lineTo(center-20,y-8);
      ctx.moveTo(center+20,y-8); ctx.lineTo(center+74,y-8); ctx.stroke();
      ctx.beginPath(); ctx.arc(center,y-8,11,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(center+8,y); ctx.lineTo(center+19,y+11); ctx.stroke();
    } else if(design==="horror") {
      ctx.globalAlpha=.9; ctx.font="34px Georgia"; ctx.textAlign="center";
      ctx.fillText("☾  ✦  ☽",center,y-7);
    } else if(design==="sci-fi") {
      ctx.globalAlpha=.8; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(center-82,y-8); ctx.lineTo(center-24,y-8);
      ctx.moveTo(center+24,y-8); ctx.lineTo(center+82,y-8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(center,y-23); ctx.lineTo(center+15,y-8); ctx.lineTo(center,y+7); ctx.lineTo(center-15,y-8); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(center,y-8,4,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }
  function splitWords(text) { return text.trim() ? text.trim().split(/\s+/) : []; }
  function wrapParagraph(text,maxWidth) {
    const words=splitWords(text);
    const lines=[];
    let line="";
    for(const word of words) {
      const candidate=line ? line+" "+word : word;
      if(line && ctx.measureText(candidate).width>maxWidth) { lines.push(line); line=""; }
      let fragment="";
      for(const character of word) {
        const next=fragment+character;
        if(fragment && ctx.measureText(next).width>maxWidth) {
          if(line) { lines.push(line); line=""; }
          lines.push(fragment);
          fragment=character;
        } else fragment=next;
      }
      if(fragment) {
        const joined=line ? line+" "+fragment : fragment;
        if(line && ctx.measureText(joined).width>maxWidth) { lines.push(line); line=fragment; }
        else line=joined;
      }
    }
    if(line) lines.push(line);
    return lines;
  }
  function drawJustifiedLine(text,x,y,maxWidth,isLast) {
    if(settings.align!=="justify" || isLast || !text.includes(" ")) {
      ctx.textAlign="left"; ctx.fillText(text,x,y); return;
    }
    const words=text.split(" ");
    const wordsWidth=words.reduce((sum,word)=>sum+ctx.measureText(word).width,0);
    const gap=(maxWidth-wordsWidth)/(words.length-1);
    if(!Number.isFinite(gap) || gap<0 || gap>settings.fontSize*1.5) { ctx.textAlign="left"; ctx.fillText(text,x,y); return; }
    let cursor=x;
    for(const word of words) { ctx.fillText(word,cursor,y); cursor+=ctx.measureText(word).width+gap; }
  }
  function drawDivider(kind,cx,y) {
    ctx.save();
    ctx.fillStyle=settings.ink;
    ctx.strokeStyle=settings.ink;
    ctx.globalAlpha=.8;
    if(kind==="dots" || kind==="asterisks") {
      ctx.font=(kind==="dots"?"20px Georgia":"24px Georgia");
      ctx.textAlign="center";
      ctx.fillText(kind==="dots"?"•  •  •":"*  *  *",cx,y);
    } else if(kind==="flourish") {
      ctx.font="34px Georgia"; ctx.textAlign="center"; ctx.fillText("❦",cx,y+4);
    } else if(kind==="line") {
      ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(cx-55,y-7); ctx.lineTo(cx+55,y-7); ctx.stroke();
    }
    ctx.restore();
  }
  function drawCreditDivider(kind,margin,width,y) {
    if(kind==="none") return;
    ctx.save();
    ctx.strokeStyle=settings.ink;
    ctx.fillStyle=settings.ink;
    ctx.globalAlpha=.55;
    ctx.lineWidth=2;
    if(kind==="line") {
      ctx.beginPath(); ctx.moveTo(margin,y); ctx.lineTo(width-margin,y); ctx.stroke();
    } else {
      const center=width/2, halfSpan=Math.min(110,(width-margin*2)*.18);
      ctx.beginPath(); ctx.moveTo(margin,y); ctx.lineTo(center-halfSpan,y);
      ctx.moveTo(center+halfSpan,y); ctx.lineTo(width-margin,y); ctx.stroke();
      ctx.globalAlpha=.85;
      if(kind==="dots") {
        ctx.font="20px Georgia"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("•  •  •",center,y);
      } else if(kind==="asterisks") {
        ctx.font="24px Georgia"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("*  *  *",center,y);
      } else if(kind==="flourish") {
        ctx.font="34px Georgia"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("❦",center,y+1);
      }
    }
    ctx.restore();
  }
  function effectiveExcerptFontSize() {
    const words=splitWords($("excerpt").value).length;
    const boost=words>0 && words<=100 ? 4 : words<=220 && words>100 ? 2 : 0;
    return Math.min(38,settings.fontSize+boost);
  }
  function layoutPage() {
    const {width,height}=dimensions();
    const excerptFontSize=effectiveExcerptFontSize();
    const margin=width*settings.margin/100;
    const top=height*settings.topPadding/100;
    const bottom=height*settings.bottomPadding/100;
    const contentWidth=width-margin*2;
    const bookTitle=$("book-title").value.trim(), author=$("author").value.trim();
    const hasCredits=Boolean(bookTitle || author);
    const chapter=$("chapter").value.trim(), subtitle=$("subtitle").value.trim();
    const socialPlatforms = [
      ["bluesky","BS"],["facebook","f"],["instagram","IG"],["tiktok","TT"],["youtube","YT"],
      ["twitch","TW"],["threads","TH"],["x","X"],["website","↗"]
    ].filter(([id]) => $("social-"+id).checked && $("social-"+id+"-value").value.trim())
      .map(([id,icon]) => ({id,icon,label:({bluesky:"Bluesky",facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",youtube:"YouTube",twitch:"Twitch",threads:"Threads",x:"X",website:"Website"})[id],value:$("social-"+id+"-value").value.trim()}));
    ctx.font=excerptFontSize+"px "+JSON.stringify(settings.font)+", Georgia, serif";
    const lineHeight=excerptFontSize*settings.lineHeight;
    let y=top;
    const creditFont=Math.max(25,Math.round(settings.fontSize*.95));
    if(hasCredits) y+=creditFont*1.5 + 60;
    if(chapter) {
      ctx.font="bold "+Math.round(settings.fontSize*1.2)+"px "+JSON.stringify(settings.font)+", Georgia, serif";
      const titleLines=wrapParagraph(chapter,contentWidth);
      y+=titleLines.length*Math.round(settings.fontSize*1.65);
      if(subtitle) { ctx.font="italic "+Math.round(settings.fontSize*.85)+"px "+JSON.stringify(settings.font)+", Georgia, serif"; y+=Math.round(settings.fontSize*1.3); }
      if(settings.divider!=="none") y+=settings.fontSize*1.5;
      y+=settings.fontSize*1.2;
    }
    // Keep a deliberate visual breath between the heading area and the excerpt.
    if(hasCredits || chapter || subtitle) y+=lineHeight*.8;
    const bodyTop=y;
    const text=$("excerpt").value.replace(/\r\n?/g,"\n");
    const paragraphs=text.split(/\n+/).map(p=>p.trim()).filter(Boolean);
    const bodyFont=excerptFontSize;
    ctx.font=bodyFont+"px "+JSON.stringify(settings.font)+", Georgia, serif";
    const bodyLines=[];
    for(let p=0;p<paragraphs.length;p++) {
      const lines=wrapParagraph(paragraphs[p],contentWidth);
      for(let i=0;i<lines.length;i++) bodyLines.push({text:lines[i],last:i===lines.length-1,paragraphLast:i===lines.length-1&&p===paragraphs.length-1});
      if(p<paragraphs.length-1) bodyLines.push({space:true});
    }
    const lineY=[];
    let cursor=bodyTop;
    for(const line of bodyLines) {
      if(line.space) cursor+=lineHeight*settings.paragraphSpace;
      else { lineY.push({line,y:cursor}); cursor+=lineHeight; }
    }
    const contentBottom=height-bottom-(settings.pageNumber!=="none"?height*.045:0);
    const overflow=cursor-lineHeight>contentBottom+1;
    const footerHeight=socialPlatforms.length ? 86 : 0;
    return {width,height,margin,top,bottom,contentWidth,bookTitle,author,socialPlatforms,chapter,subtitle,bodyTop,bodyLines,lineY,contentBottom:contentBottom-footerHeight,overflow:cursor-lineHeight>contentBottom-footerHeight+1,headerHeight:top,footerHeight,excerptFontSize};
  }
  function renderPage() {
    const {width,height}=dimensions();
    canvas.width=width; canvas.height=height;
    ctx.clearRect(0,0,width,height);
    drawArtworkBackground(width,height);
    ctx.fillStyle=settings.ink; ctx.strokeStyle=settings.ink;
    const layout=layoutPage();
    drawDesignFrame(width,height,layout.margin);
    const {margin,top,contentWidth,bookTitle,author,socialPlatforms,chapter,subtitle,excerptFontSize}=layout;
    const center=width/2;
    let y=top;
    if(layout.bookTitle || layout.author) {
      const creditFont=Math.max(25,Math.round(settings.fontSize*.95));
      ctx.font="bold "+creditFont+"px "+JSON.stringify(settings.font)+", Georgia, serif";
      ctx.textAlign="left";
      if(bookTitle) ctx.fillText(bookTitle,margin,y+creditFont,contentWidth*.58);
      ctx.font=creditFont+"px "+JSON.stringify(settings.font)+", Georgia, serif";
      ctx.textAlign="right";
      if(author) ctx.fillText(author,width-margin,y+creditFont,contentWidth*.38);
      y+=creditFont*1.5;
      drawCreditDivider(settings.creditDivider,margin,width,y+8);
      y+=60;
    }
    if(chapter) {
      ctx.textAlign="center"; ctx.font="bold "+Math.round(settings.fontSize*1.2)+"px "+JSON.stringify(settings.font)+", Georgia, serif";
      const titleLines=wrapParagraph(chapter,contentWidth);
      drawChapterTreatment(y+Math.round(settings.fontSize*1.65),center,contentWidth);
      for(const line of titleLines) { y+=Math.round(settings.fontSize*1.65); ctx.fillText(line,center,y,contentWidth); }
      if(subtitle) { ctx.font="italic "+Math.round(settings.fontSize*.85)+"px "+JSON.stringify(settings.font)+", Georgia, serif"; y+=Math.round(settings.fontSize*1.3); ctx.fillText(subtitle,center,y,contentWidth); }
      if(settings.divider!=="none") { y+=settings.fontSize*1.1; drawDivider(settings.divider,center,y); }
    }
    ctx.save();
    const clipTop=layout.bodyTop-layout.excerptFontSize*1.25;
    ctx.beginPath(); ctx.rect(margin,clipTop,contentWidth,Math.max(0,layout.contentBottom-clipTop)); ctx.clip();
    ctx.font=layout.excerptFontSize+"px "+JSON.stringify(settings.font)+", Georgia, serif";
    ctx.fillStyle=settings.ink; ctx.textBaseline="alphabetic";
    for(const item of layout.lineY) {
      if(settings.align==="justify") drawJustifiedLine(item.line.text,margin,item.y,contentWidth,item.line.paragraphLast);
      else { ctx.textAlign="left"; ctx.fillText(item.line.text,margin,item.y); }
    }
    ctx.restore();
    if(socialPlatforms.length) {
      ctx.save(); ctx.fillStyle=settings.ink; ctx.strokeStyle=settings.ink;
      const footerY=height-layout.bottom-52;
      ctx.globalAlpha=.45; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(margin,footerY-18); ctx.lineTo(width-margin,footerY-18); ctx.stroke();
      ctx.globalAlpha=.9;
      const gap=24, iconSize=34, labelGap=9, itemGap=26;
      ctx.font="18px "+JSON.stringify(settings.font)+", Georgia, serif";
      const measured=socialPlatforms.map(item=>({...item,shown:item.value.replace(/^https?:\/\//,"").replace(/\/$/,""),textWidth:Math.min(ctx.measureText(item.value.replace(/^https?:\/\//,"").replace(/\/$/,"")).width,210)}));
      const totalWidth=measured.reduce((sum,item)=>sum+iconSize+labelGap+item.textWidth,0)+itemGap*Math.max(0,measured.length-1);
      let x=Math.max(margin,(width-totalWidth)/2), yIcon=footerY+2, row=0;
      for(const item of measured) {
        const itemWidth=iconSize+labelGap+item.textWidth;
        if(x+itemWidth>width-margin && x>margin) { row++; x=margin; yIcon=footerY+2+row*42; }
        ctx.save();
        ctx.globalAlpha=.95; ctx.strokeStyle=settings.ink; ctx.fillStyle=settings.ink;
        ctx.lineWidth=2.4; ctx.lineCap="round"; ctx.lineJoin="round";
        const ix=x+iconSize/2, iy=yIcon+iconSize/2, r=iconSize*.34;
        if(item.id==="instagram") {
          ctx.beginPath(); ctx.roundRect(ix-r,iy-r,r*2,r*2,6); ctx.stroke();
          ctx.beginPath(); ctx.arc(ix,iy,r*.42,0,Math.PI*2); ctx.stroke();
          ctx.beginPath(); ctx.arc(ix+r*.55,iy-r*.55,1.7,0,Math.PI*2); ctx.fill();
        } else if(item.id==="youtube") {
          ctx.beginPath(); ctx.roundRect(ix-r*1.25,iy-r*.78,r*2.5,r*1.56,5); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix-r*.25,iy-r*.42); ctx.lineTo(ix+r*.42,iy); ctx.lineTo(ix-r*.25,iy+r*.42); ctx.closePath(); ctx.fill();
        } else if(item.id==="tiktok") {
          ctx.beginPath(); ctx.moveTo(ix+3,iy-r); ctx.lineTo(ix+3,iy+r*.35); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix+3,iy-r); ctx.lineTo(ix+r*.65,iy-r*.72); ctx.stroke();
          ctx.beginPath(); ctx.arc(ix-r*.28,iy+r*.35,r*.42,0,Math.PI*2); ctx.stroke();
        } else if(item.id==="x") {
          ctx.beginPath(); ctx.moveTo(ix-r,iy-r); ctx.lineTo(ix+r,iy+r); ctx.moveTo(ix+r,iy-r); ctx.lineTo(ix-r,iy+r); ctx.stroke();
        } else if(item.id==="threads") {
          ctx.font="bold 28px Georgia, serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("@",ix,iy+1);
        } else if(item.id==="website") {
          ctx.beginPath(); ctx.arc(ix,iy,r,0,Math.PI*2); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(ix,iy,r*.45,r,0,0,Math.PI*2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ix-r,iy); ctx.lineTo(ix+r,iy); ctx.stroke();
        } else if(item.id==="facebook") {
          ctx.font="bold 31px Arial, sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("f",ix,iy+1);
        } else if(item.id==="twitch") {
          ctx.beginPath(); ctx.rect(ix-r,iy-r*.72,r*2,r*1.35); ctx.moveTo(ix-r*.3,iy+r*.63); ctx.lineTo(ix-r*.52,iy+r); ctx.lineTo(ix+r*.1,iy+r*.63); ctx.stroke();
          ctx.font="bold 13px Arial, sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("T",ix,iy-1);
        } else if(item.id==="bluesky") {
          ctx.beginPath(); ctx.moveTo(ix,iy); ctx.bezierCurveTo(ix-r*1.4,iy-r*1.7,ix-r*1.4,iy-r*.2,ix,iy); ctx.bezierCurveTo(ix+r*1.4,iy-r*1.7,ix+r*1.4,iy-r*.2,ix,iy); ctx.bezierCurveTo(ix-r*.8,iy+r*.1,ix-r*.9,iy+r*.8,ix,iy); ctx.bezierCurveTo(ix+r*.9,iy+r*.8,ix+r*.8,iy+r*.1,ix,iy); ctx.stroke();
        }
        ctx.font="18px "+JSON.stringify(settings.font)+", Georgia, serif"; ctx.textAlign="left"; ctx.textBaseline="middle";
        ctx.fillText(item.shown,x+iconSize+labelGap,yIcon+iconSize/2,item.textWidth);
        ctx.restore();
        x+=itemWidth+itemGap;
      }
      ctx.restore();
    }
    if(settings.pageNumber!=="none" && settings.pageNumberText) {
      ctx.save(); ctx.globalAlpha=.85; ctx.font="18px "+JSON.stringify(settings.font)+", Georgia, serif";
      const numberY=height-layout.bottom*.42;
      if(settings.pageNumber==="center") { ctx.textAlign="center"; ctx.fillText(settings.pageNumberText,center,numberY); }
      else { ctx.textAlign="right"; ctx.fillText(settings.pageNumberText,width-margin,numberY); }
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle=settings.ink;
    ctx.globalAlpha=.72;
    ctx.font="16px "+JSON.stringify(settings.font)+", Georgia, serif";
    ctx.textAlign="center";
    ctx.textBaseline="alphabetic";
    ctx.fillText("generated @ tlcstoryworks.github.io",center,height-22);
    ctx.restore();
    lastLayout=layout;
    updateStatus(layout);
  }
  function updateStatus(layout) {
    const words=splitWords($("excerpt").value).length;
    $("word-count").textContent=words+" "+(words===1?"word":"words");
    $("character-count").textContent=$("excerpt").value.length+" characters";
    const status=$("fit-status"), message=$("overflow-message");
    if(!$("excerpt").value.trim()) {
      status.textContent="Add an excerpt to begin."; status.className="fit-status";
      message.hidden=true; $("download").disabled=true;
    } else if(layout.overflow) {
      status.textContent="Text exceeds page"; status.className="fit-status warning";
      message.hidden=false;
      message.textContent="This excerpt doesn't fit in the current page area. Your typography and layout settings have been preserved. Shorten the excerpt, reduce margins, or adjust the type size/spacing before exporting.";
      $("download").disabled=true;
    } else {
      status.textContent="Fits on the page"; status.className="fit-status good";
      message.hidden=true; $("download").disabled=false;
    }
  }
  function applySharedHandle() {
    const handle=$("shared-handle").value.trim();
    if(!handle) return;
    const platforms=["bluesky","facebook","instagram","tiktok","youtube","twitch","threads","x","website"];
    let applied=0;
    for(const id of platforms) {
      if($("social-"+id).checked) {
        $("social-"+id+"-value").value=handle;
        applied++;
      }
    }
    if(applied===0) {
      $("shared-handle-status").textContent="Select one or more platforms first.";
      return;
    }
    $("shared-handle-status").textContent="Applied to "+applied+" selected "+(applied===1?"platform.":"platforms.");
    renderPage();
  }
  function download() {
    if(!lastLayout || lastLayout.overflow || !$("excerpt").value.trim()) return;
    const title=($("book-title").value.trim()||"book-page").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50)||"book-page";
    const filename=title+"-square.png";
    const dataUrl=canvas.toDataURL("image/png");
    const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);

    if(isIOS) {
      // iOS Safari may ignore the download attribute for generated canvas images.
      // Prefer its native share sheet so the user can save the PNG to Files.
      try {
        const base64=dataUrl.split(",")[1];
        const binary=atob(base64);
        const bytes=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
        const file=new File([bytes],filename,{type:"image/png"});
        if(navigator.share && navigator.canShare && navigator.canShare({files:[file]})) {
          $("export-status").textContent="Choose Save to Files or another destination in the iOS share sheet.";
          navigator.share({files:[file],title:"Book Page PNG"}).catch(error=>{
            if(error.name!=="AbortError") $("export-status").textContent="Sharing wasn't available. Try Export PNG again, or open this page in Safari.";
          });
          return;
        }
      } catch(error) {
        // Continue to the open-image fallback below.
      }
      // Older iOS versions can save the image from Safari's image viewer.
      const opened=window.open(dataUrl,"_blank");
      $("export-status").textContent=opened
        ? "The PNG opened in a new tab. Press and hold the image to save it."
        : "Your browser blocked the image tab. Try opening this page in Safari and exporting again.";
      return;
    }

    const link=document.createElement("a");
    link.download=filename;
    link.href=dataUrl;
    link.click();
  }
  function resetSettings() {
    settings={...DEFAULTS};
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    applySettingsToControls();
    renderPage();
  }
  function bindEvents() {
    for(const id of ["design","font","font-size","line-height","align","margin","paragraph-space","top-padding","bottom-padding","page-number","page-number-text","divider","credit-divider","paper","ink","artwork","artwork-opacity","artwork-fit","artwork-placement"]) {
      $(id).addEventListener("input",()=>{ readControls(id); renderPage(); });
      $(id).addEventListener("change",()=>{ readControls(id); renderPage(); });
    }
    $("artwork-gallery").addEventListener("click",event=>{
      const button=event.target.closest("[data-artwork]");
      if(!button) return;
      $("artwork").value=button.dataset.artwork;
      readControls("artwork");
      updateArtworkGallerySelection();
      renderPage();
    });
    $("artwork").addEventListener("change",updateArtworkGallerySelection);
    $("style").addEventListener("change",()=>{setStylePreset($("style").value);saveSettings();renderPage();});
    $("excerpt").addEventListener("input",renderPage);
    for(const id of ["book-title","author","chapter","subtitle"]) $(id).addEventListener("input",renderPage);
    for(const id of ["bluesky","facebook","instagram","tiktok","youtube","twitch","threads","x","website"]) {
      $("social-"+id).addEventListener("change",renderPage);
      $("social-"+id+"-value").addEventListener("input",renderPage);
    }
    $("apply-shared-handle").addEventListener("click",applySharedHandle);
    $("download").addEventListener("click",download);
    $("reset-settings").addEventListener("click",resetSettings);
  }
  applySettingsToControls();
  renderArtworkGallery();
  updateArtworkGallerySelection();
  bindEvents();
  renderPage();
})();