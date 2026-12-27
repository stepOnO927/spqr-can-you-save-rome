import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true});
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},locale:'en-US'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:5173'?r.continue():r.abort());
 await p.goto('http://127.0.0.1:5173/');
 const click=s=>p.locator(s).first().click();
 await click('#setup-language');await click('#quick-start');
p.setDefaultTimeout(60000)
const cmd=async(k,key)=>click('[data-do="'+k+'"]'+(key!=null?'[data-key="'+key+'"]':''))
const msg=()=>p.locator('.imm-msg').innerText()
const months=async n=>{for(let i=0;i<n;i++)await click('#step')}
const tab=async i=>{await click('#imm-open');await cmd('tab',i)}
await tab(0)
console.log(await p.locator('[data-sel=place]').inputValue());await p.locator('[data-sel=place]').selectOption('gaul');await cmd('train','author')
assert.match(await msg(),/已执行/)
await cmd('close')
await tab(1);await cmd('study','ritual_precinct')
assert.match(await msg(),/已执行/)
await cmd('close')
await months(4)
await tab(0);await cmd('commission');console.log('commission',await msg())
await cmd('close')
await tab(1);await cmd('build','ritual_precinct');console.log('ritual',await msg())
await cmd('close')
await tab(3);await cmd('study','roads');console.log('roads',await msg())
await cmd('close')
await months(4)
await tab(3);await cmd('discipline','engineering');console.log('engineering',await msg())
await cmd('close')
await tab(0)
console.log('gallery',await p.locator('.imm-art').count());assert.ok(await p.locator('.imm-art').count())
await cmd('close')
await tab(2);await cmd('locate','roma')
console.log('capitals',await p.locator('#map-svg circle[r="18"]').count())
await click('[data-court="senate"]');await click('[data-imm-diplomacy]')
await cmd('treaty','mutual');console.log('wartime refusal',await msg())
await cmd('close')
for(let i=0;i<6;i++){await tab(0);await cmd('map',i);assert.equal(await p.locator('#map-svg').count(),1)}
await p.setViewportSize({width:390,height:844});await tab(1)
assert.ok(await p.locator('.imm').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
await cmd('close')
assert.deepEqual(errors,[]);
}finally{await browser.close()}
