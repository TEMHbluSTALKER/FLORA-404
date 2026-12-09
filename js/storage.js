import { DEFAULT_STATE, STORAGE_KEY } from "./data.js";

export function loadState(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return {state:{...DEFAULT_STATE},available:true,recovered:false};
    const parsed=JSON.parse(raw);
    if(!parsed || typeof parsed!=="object" || Array.isArray(parsed)) throw new Error("Invalid state");
    return {state:{...DEFAULT_STATE,...parsed},available:true,recovered:false};
  }catch(error){
    return {state:{...DEFAULT_STATE},available:false,recovered:true};
  }
}
export function saveState(state){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}
  catch(error){return false;}
}
export function resetState(){
  try{localStorage.removeItem(STORAGE_KEY);return true;}
  catch(error){return false;}
}
