import { DEFAULT_STATE, PALETTES, FONTS } from "./data.js";
import { loadState, saveState, resetState } from "./storage.js";

const loaded = loadState();
let state = loaded.state;
let storageAvailable = loaded.available;
let toastTimer;
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const pageNames = { brand:"БРЕНД", color:"ЦВЕТ", type:"ТИПОГРАФИКА" };
function fontFor(role){ return FONTS[state[`${role}FontId`]] || FONTS.cormorant; }
function currentPalette(){ return PALETTES[state.paletteId] || PALETTES.herbarium; }

function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char]));
}
function persist(){
  if (!storageAvailable) return;
  storageAvailable = saveState(state);
  if (!storageAvailable) showStorageNotice("Не удалось сохранить черновик. Работа продолжается без сохранения в этом браузере.");
  else $("#saved-inline").textContent = "● Черновик сохранён";
}
function showStorageNotice(message){
  const el=$("#storage-notice");
  if(el){el.hidden=false;el.textContent=message;}
}
function showToast(message){
  const el=$("#toast"); if(!el)return;
  el.textContent=message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),1900);
}
function setPage(page){
  if (!pageNames[page]) return;
  $$("[data-section]").forEach(section=>{
    const active=section.dataset.section===page;
    section.hidden=!active; section.classList.toggle("active",active);
  });
  $$(".nav-item").forEach(button=>button.classList.toggle("active",button.dataset.page===page));
  $("#current-crumb").textContent=pageNames[page];
  history.replaceState(null,"",`#${page}`);
  window.scrollTo({top:0,behavior:"smooth"});
}
function updateBrand(){
  const name=escapeHTML(state.name.trim() || "FLORA 404");
  $("#hero-brand-name").innerHTML=name.replace(/404/g,"<span>404</span>");
  $("#hero-brand-slogan").textContent=state.slogan || "Архив невозможной флоры";
  $("#field-name").value=state.name;
  $("#field-slogan").value=state.slogan;
  $("#field-audience").value=state.audience;
  $("#field-goal").value=state.goal;
  $("#field-character").value=state.character;
  $("#error-name").textContent=state.name.trim() ? "" : "Введите название бренда.";
  $("#error-slogan").textContent=state.slogan.trim() ? "" : "Введите слоган.";
  $("#field-name").setAttribute("aria-invalid",String(!state.name.trim()));
  $("#field-slogan").setAttribute("aria-invalid",String(!state.slogan.trim()));
}
function applyTheme(){
  const p=currentPalette();
  const root=document.documentElement;
  const variables = {
    "--bg":p.bg, "--ink":p.ink, "--accent":p.accent, "--soft":p.soft,
    "--paper":p.surface, "--surface":p.surface, "--surface-2":p.surface2,
    "--surface-3":p.surface3, "--surface-4":p.surface4,
    "--muted":p.muted, "--line":p.line, "--hover":p.hover,
    "--inverse-bg":p.inverseBg, "--inverse-bg-2":p.inverseBg2,
    "--inverse-text":p.inverseText, "--inverse-muted":p.inverseMuted,
    "--inverse-soft":p.inverseSoft, "--inverse-accent":p.inverseAccent,
    "--inverse-line":p.inverseLine, "--inverse-accent-text":p.inverseAccentText,
    "--accent-text":p.accentText, "--plant-filter":p.plantFilter || "none"
  };
  Object.entries(variables).forEach(([name,value])=>root.style.setProperty(name,value));
}

function renderPaletteCards(){
  $$(".palette-card").forEach(card=>{
    const selected=card.dataset.palette===state.paletteId;
    const palette=PALETTES[card.dataset.palette];
    card.classList.toggle("selected",selected);
    $(".selected-mark",card).textContent=selected?"✓ ВЫБРАНО":"ВЫБРАТЬ";
    card.setAttribute("aria-pressed",String(selected));
    if(palette?.swatches){
      $(".swatch-row",card).innerHTML=palette.swatches.map(hex=>`<i style="background:${hex}"></i>`).join("");
    }
  });
  const p=currentPalette();
  const preview=$("#palette-preview");
  preview.style.setProperty("--preview-bg",p.bg);
  preview.style.setProperty("--preview-ink",p.ink);
  preview.style.setProperty("--preview-accent",p.accent);
  preview.style.setProperty("--preview-button-text",p.accentText);
  const swatches=p.swatches
    ? p.swatches.map((hex,index)=>[p.swatchLabels?.[index] || `Цвет ${index+1}`,hex])
    : [["Фон",p.bg],["Текст",p.ink],["Акцент",p.accent],["Доп.",p.soft]];
  $("#color-values").innerHTML=swatches
    .map(([label,hex])=>`<div class="color-value"><div class="color-chip" style="background:${hex}"></div><strong>${hex}</strong><span>${label}</span><button class="copy-hex" type="button" data-copy="${hex}">Копировать</button></div>`).join("");
  const ratio=contrastRatio(p.ink,p.bg).toFixed(2);
  const accentRatio=contrastRatio(p.accentText,p.accent).toFixed(2);
  $("#contrast-line").textContent=`Контраст основного текста: ${ratio}:1 · Контраст текста на акцентной кнопке: ${accentRatio}:1. Значения рассчитаны по формуле WCAG.`;
}
function contrastRatio(foreground,background){
  const lum=hex=>{const rgb=hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
  const a=lum(foreground),b=lum(background);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

function updateTypography(){
  const controls = [
    ["heading-font","headingFontId"],["heading-weight","headingWeight"],["heading-size","headingSize"],
    ["body-font","bodyFontId"],["body-weight","bodyWeight"],["body-size","bodySize"],
    ["tech-font","techFontId"],["tech-weight","techWeight"],["tech-size","techSize"],
    ["type-heading-text","typeHeading"],["type-body-text","typeBody"]
  ];
  controls.forEach(([id,key])=>{ const el=document.getElementById(id); if(el) el.value=state[key]; });
  $("#heading-size-value").textContent=`${state.headingSize} px`;
  $("#body-size-value").textContent=`${state.bodySize} px`;
  $("#tech-size-value").textContent=`${state.techSize} px`;

  const panel=$("#type-preview-panel");
  panel.style.setProperty("--spec-heading-font",fontFor("heading").family);
  panel.style.setProperty("--spec-heading-weight",state.headingWeight);
  panel.style.setProperty("--spec-heading-size",`${state.headingSize}px`);
  panel.style.setProperty("--spec-body-font",fontFor("body").family);
  panel.style.setProperty("--spec-body-weight",state.bodyWeight);
  panel.style.setProperty("--spec-body-size",`${state.bodySize}px`);
  panel.style.setProperty("--spec-tech-font",fontFor("tech").family);
  panel.style.setProperty("--spec-tech-weight",state.techWeight);
  panel.style.setProperty("--spec-tech-size",`${state.techSize}px`);
  $("#type-preview-heading").textContent=state.typeHeading || "Введите заголовок";
  $("#type-preview-body").textContent=state.typeBody || "Введите основной текст";
}

function updateAll(){ applyTheme(); updateBrand(); renderPaletteCards(); updateTypography(); }

$$(".nav-item[data-page]").forEach(button=>button.addEventListener("click",()=>setPage(button.dataset.page)));
$$("[data-go]").forEach(button=>button.addEventListener("click",()=>setPage(button.dataset.go)));
$$("[data-state]").forEach(control=>{
  const eventName=(control.type==="range" || control.tagName==="TEXTAREA" || (control.tagName==="INPUT" && control.type==="text")) ? "input" : "change";
  control.addEventListener(eventName,()=>{
    const key=control.dataset.state;
    const numeric=["headingWeight","headingSize","bodyWeight","bodySize","techWeight","techSize"].includes(key);
    state[key]=numeric ? Number(control.value) : control.value;
    if(["name","slogan","audience","goal","character"].includes(key)) updateBrand();
    if(["headingFontId","headingWeight","headingSize","bodyFontId","bodyWeight","bodySize","techFontId","techWeight","techSize","typeHeading","typeBody"].includes(key)) updateTypography();
    persist();
  });
});
$("#reset-button").addEventListener("click",()=>{
  state={...DEFAULT_STATE}; resetState();
  $$("[data-state]").forEach(control=>{const key=control.dataset.state;if(key in state)control.value=state[key]});
  updateAll(); showToast("Демонстрационные настройки восстановлены");
});
if(!storageAvailable){
  showStorageNotice(loaded.recovered?"Не удалось прочитать сохранённый черновик. Загружены демонстрационные данные.":"Хранилище браузера недоступно. Сайт продолжает работать без сохранения.");
  $("#saved-inline").textContent="● Без сохранения";
}
$$("[data-state]").forEach(control=>{const key=control.dataset.state;if(key in state)control.value=state[key]});
updateAll();

$$(".palette-card").forEach(button=>button.addEventListener("click",()=>{
  state.paletteId=button.dataset.palette;
  applyTheme(); renderPaletteCards(); persist();
}));
$("#color-values").addEventListener("click",async event=>{
  const button=event.target.closest("[data-copy]"); if(!button)return;
  try{await navigator.clipboard.writeText(button.dataset.copy);showToast(`${button.dataset.copy} скопирован`)}
  catch{showToast(`HEX: ${button.dataset.copy}`)}
});
