// Resolve browser storage inside each call: some privacy settings reject even
// reading window.localStorage or window.sessionStorage.
export function browserStorage(kind){
 if(!['localStorage','sessionStorage'].includes(kind))throw new Error('Unknown browser storage');
 return {
  getItem(key){try{return globalThis[kind]?.getItem(key)??null}catch{return null}},
  setItem(key,value){globalThis[kind].setItem(key,value)},
  removeItem(key){globalThis[kind].removeItem(key)}
 };
}

export function tryStore(storage,key,value){
 try{storage.setItem(key,value);return true}catch{return false}
}
