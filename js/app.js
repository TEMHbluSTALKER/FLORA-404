import { DEFAULT_STATE } from "./data.js";
import { loadState, saveState, resetState } from "./storage.js";

const loaded = loadState();
let state = loaded.state;
let storageAvailable = loaded.available;
let toastTimer;
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const pageNames = { brand:"БРЕНД" };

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
function updateAll(){ updateBrand(); }

$$(".nav-item[data-page]").forEach(button=>button.addEventListener("click",()=>setPage(button.dataset.page)));
$$("[data-go]").forEach(button=>button.addEventListener("click",()=>setPage(button.dataset.go)));
$$("[data-state]").forEach(control=>{
  const eventName=(control.tagName==="TEXTAREA" || (control.tagName==="INPUT" && control.type==="text")) ? "input" : "change";
  control.addEventListener(eventName,()=>{
    state[control.dataset.state]=control.value;
    updateBrand();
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
