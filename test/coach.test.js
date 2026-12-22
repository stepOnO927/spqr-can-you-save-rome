import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {initializeExperience,recordExperience,setGuide,tutorialStep} from '../experience.js?v=first-play-polish-4';
import {join,order,advanceLiving} from '../living.js';
import {plots} from '../provinces.js';

test('a march issued before inspection does not force a second march after reload',()=>{
 const s=newGame('caesar'),x=initializeExperience(s,{guided:true});
 recordExperience(s,'territory','cisalpine');recordExperience(s,'army','xiii');
 x.guide.pendingMarch={id:'xiii',to:'italiaN'};
 recordExperience(s,'order','italiaN');recordExperience(s,'advance');
 const save=JSON.parse(JSON.stringify(s));upgradeSave(save);
 assert.equal(tutorialStep(save).key,'supply');
 recordExperience(save,'supply','xiii');
 assert.equal(tutorialStep(save).key,'chronicle');
 assert.equal(save.experience.actions.order,1);
 setGuide(s,'restart');assert.equal(s.experience.guide.pendingMarch,undefined);
});

test('lost cargo can be retried and the receipt records only a real sale',()=>{
 const s=newGame('han'),w=join(s),id='hanGuanzhong',g=plots(id)[0].good;
 const r=s.regions.find(r=>r.id===id);
 assert.ok(order(s,'work',{id,g}));
 r.owner='rebels';s.month++;advanceLiving(s);
 assert.equal(w.lesson.stage,'lost');
 r.owner='han';assert.ok(order(s,'work',{id,g}));
 s.month++;advanceLiving(s);
 assert.equal(w.lesson.stage,'stock');
 const before=s.factions.han.treasury;
 assert.ok(order(s,'sell',{g}));
 assert.equal(w.lesson.stage,'sold');
 assert.equal(w.lesson.cash,s.factions.han.treasury-before);
});
