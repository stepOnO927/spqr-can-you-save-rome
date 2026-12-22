// Leave native editing and explicit save export controls alone.
for(const type of ['selectstart','copy','contextmenu']){
 document.addEventListener(type,event=>{
  if(event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[data-copyable]'))return;
  if(type==='copy'&&document.activeElement?.matches('input,textarea,[contenteditable="true"]'))return;
  event.preventDefault();
 });
}
