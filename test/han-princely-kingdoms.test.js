import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,loadHanSave,tick} from '../han/engine.js?v=world-main-merge-1';
import {princelyKingdom,princelySuccessionCandidates,petitionPrincelySuccession,grantPrincelyPatronage,fundPrincelyRelief} from '../han/princely-kingdoms.js';
import {applyEffects,focusById} from '../han/focus.js?v=world-main-merge-1';

test('Han kingdoms have princes and appointed chancellors without becoming foreign states',()=>{
 const s=newHanGame('han',{seed:49});
 for(const [region,princeId] of [['huaiyang','liu-qin'],['chu','liu-xiao'],['dongping','liu-yu']]){
  const site=s.regions.find(r=>r.id===region),entry=princelyKingdom(s,region);
  assert.equal(site.owner,'han');assert.equal(entry.princeId,princeId);
  assert.equal(entry.imperialCourt,'han');assert.equal(entry.militaryCommand,'imperial');assert.equal(entry.foreignRelations,'imperial');
  assert.equal(s.persons[site.administratorId].title[0],'Kingdom chancellor');
  assert.notEqual(site.administratorId,princeId);
 }
 assert.equal(princelyKingdom(s,'zhao').princeId,null,'an unattested prince is not invented');
 assert.equal(s.factions.huaiyang,undefined);
 assert.deepEqual(princelyKingdom(s,'chu').recorded,{year:-49,month:1});
});

test('a forged non-Liu prince cannot replace the recorded royal household',()=>{
 const s=newHanGame('han',{seed:49});
 s.persons['shi-gao'].role='prince';s.persons['shi-gao'].fief='chu';
 s.princelyKingdoms.chu.princeId='shi-gao';
 const loaded=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.equal(princelyKingdom(loaded,'chu').princeId,'liu-xiao');
});

test('court patronage and royal relief spend separate treasuries, change loyalty and survive saves',()=>{
 let s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),entry=princelyKingdom(s,'chu');
 const court=s.factions.han.treasury,loyalty=entry.loyalty,local=site.loyalty;
 assert.equal(grantPrincelyPatronage(s,'chu').ok,true);
 assert.equal(s.factions.han.treasury,court-12);assert.equal(entry.householdTreasury,6);
 assert.equal(entry.loyalty,loyalty+7);assert.equal(site.loyalty,local+3);
 assert.equal(grantPrincelyPatronage(s,'chu').reason,'recent');
 assert.equal(fundPrincelyRelief(s,'chu').ok,true);
 assert.equal(entry.householdTreasury,3);assert.equal(site.loyalty,local+9);
 assert.equal(fundPrincelyRelief(s,'chu').reason,'recent');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));entry=princelyKingdom(s,'chu');
 assert.equal(entry.householdTreasury,3);assert.equal(entry.lastPatronage.year,-49);
 assert.equal(entry.lastRelief.month,1);
 assert.equal(s.persons[s.regions.find(r=>r.id==='chu').administratorId].title[0],'Kingdom chancellor');
});

test('a fallen or converted kingdom has no active royal privilege and cannot spend Han money',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu');
 site.owner='wusun';const before=s.factions.han.treasury;
 assert.equal(princelyKingdom(s,'chu'),null);assert.equal(grantPrincelyPatronage(s,'chu').ok,false);
 assert.equal(s.factions.han.treasury,before);
 site.owner='han';site.kind='commandery';
 assert.equal(princelyKingdom(s,'chu'),null);
 const zhao=s.regions.find(r=>r.id==='zhao');
 applyEffects(s,'han',focusById('han','han_f3'));
 assert.equal(zhao.kind,'commandery');assert.equal(princelyKingdom(s,'zhao'),null);
});

test('royal households receive bounded monthly grants and low local loyalty erodes prince loyalty',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),entry=princelyKingdom(s,'chu');
 site.loyalty=35;const before=entry.loyalty;
 tick(s);
 assert.equal(entry.loyalty,before-1);
 assert.ok(entry.householdTreasury>=0&&entry.householdTreasury<=2);
 assert.equal(entry.princeId,'liu-xiao');
});

test('a vacant Han kingdom can petition a real Liu-lineage character without inventing a historical prince',()=>{
 let s=newHanGame('han',{seed:49});
 assert.deepEqual(princelySuccessionCandidates(s,'zhao').map(p=>p.id),['fictional-liu-shang']);
 const before=s.factions.han.treasury;
 assert.equal(petitionPrincelySuccession(s,'zhao','shi-gao').reason,'candidate');
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').ok,true);
 assert.equal(s.factions.han.treasury,before-8);
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').reason,'occupied_or_pending');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 tick(s);tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,'fictional-liu-shang');
 assert.equal(s.persons['fictional-liu-shang'].fief,'zhao');
 assert.equal(s.regions.find(r=>r.id==='zhao').owner,'han');
 assert.equal(s.persons[s.regions.find(r=>r.id==='zhao').administratorId].title[0],'Kingdom chancellor');
 assert.equal(princelyKingdom(s,'zhao').militaryCommand,'imperial');
});

test('a succession petition lapses if its candidate dies or the kingdom is lost',()=>{
 const s=newHanGame('han',{seed:49});
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').ok,true);
 s.persons['fictional-liu-shang'].alive=false;
 tick(s);tick(s);tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 assert.equal(s.persons['fictional-liu-shang'].fief,undefined);
 const second=newHanGame('han',{seed:49});
 assert.equal(petitionPrincelySuccession(second,'zhao','fictional-liu-shang').ok,true);
 second.regions.find(r=>r.id==='zhao').owner='xiongnu';
 tick(second);tick(second);tick(second);
 assert.equal(princelyKingdom(second,'zhao'),null);
 assert.equal(second.persons['fictional-liu-shang'].fief,undefined);
 second.regions.find(r=>r.id==='zhao').owner='han';
 tick(second);
 assert.equal(princelyKingdom(second,'zhao').pendingSuccession,null,'a lost kingdom does not revive an old petition');
 assert.equal(princelyKingdom(second,'zhao').princeId,null);
});
