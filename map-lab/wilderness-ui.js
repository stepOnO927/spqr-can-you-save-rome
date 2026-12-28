import {regionalSource} from '../local-generation.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {wildernessSurveyQuote,startWildernessSurvey,wildernessCharterQuote,requestWildernessCharter} from '../frontier-wilderness.js';
import {activeWildernessCharter} from '../border-access.js?v=world-main-merge-1';
import {renderFootholdPanel} from './foothold-ui.js';

const LABELS={
 forest_interior:['forest interior','森林腹地'],highland_valley:['highland valley','高地山谷'],remote_hills:['remote hills','偏远丘陵'],dry_frontier:['dry frontier','干旱边疆'],desert_margin:['desert margin','沙漠边缘'],mountain_barrier:['mountain barrier','山地屏障'],
 difficult:['difficult crossing','艰难通行'],seasonal:['seasonal crossing','季节通行'],impassable:['impassable local feature','局部不可通行'],
 limited:['limited settlement','有限聚落'],camp_only:['temporary camps only','仅临时营地'],none:['no permanent settlement','不适宜永久聚落'],
 sparse:['sparse population','人口稀少'],unknown:['population uncertain','人口不明']
};
const label=(key,zh)=>LABELS[key]?.[zh?1:0]||key;

export function renderWildernessEntity({state,id,actor,language,panel,refresh}){
 const entity=localEntity(state,id),zh=language==='zh';if(entity?.type!=='wilderness'||!entity.wilderness)return;
 const w=entity.wilderness,section=document.createElement('section');section.className='theater-facts';
 const title=document.createElement('h3');title.textContent=`${zh?'荒野地带':'WILDERNESS'} · ${entity.name[zh?1:0]}`;section.append(title);
 const note=document.createElement('p');note.textContent=entity.description[zh?1:0];section.append(note);
 const survey=w.surveyedBy?.[actor],status=document.createElement('p');
 const source=regionalSource(entity);
 if(source){const context=document.createElement('a');context.href=source;context.target='_blank';context.rel='noopener noreferrer';context.textContent=zh?'附近史实地理（不证明本局荒野点）':'Nearby historical geography (not evidence for this generated site)';section.append(context)}
 const facts=document.createElement('p');facts.textContent=survey?(zh?`类型：${label(w.kind,true)} · 通行：${label(w.passability,true)} · 定居：${label(w.settlement,true)} · 居住：${label(w.occupancy,true)}。`:`Classification: ${label(w.kind,false)} · passage: ${label(w.passability,false)} · settlement: ${label(w.settlement,false)} · occupancy: ${label(w.occupancy,false)}.`):w.passability==='impassable'?(zh?`已知地理：${label(w.kind,true)} · ${label(w.passability,true)} · ${label(w.settlement,true)}。此地无法勘察或建设永久据点；居住情况未知。`:`Known geography: ${label(w.kind,false)} · ${label(w.passability,false)} · ${label(w.settlement,false)}. This site cannot be surveyed or developed as a permanent outpost; occupancy remains unknown.`):(zh?`已知地理：${label(w.kind,true)} · 通行可能${label(w.passability,true)}。定居和居住情况待勘察；此地并非可自由取得的无主地。`:`Known geography: ${label(w.kind,false)} · passage may be ${label(w.passability,false)}. Settlement and occupancy await a field survey; this is not ownerless land.`);section.append(facts);
 if(state.localCampaign?.id===actor){
  const charter=activeWildernessCharter(state,entity,actor),offer=wildernessCharterQuote(state,id,actor);
  const charterNote=document.createElement('p');charterNote.textContent=charter?(zh?`东道主的据点许可仍有 ${w.charter.until-(state.year*12+state.month)} 个月；允许本方进入此战区及勘察，勘察证实可定居后才能建设，不转移领土。`:`Host outpost charter has ${w.charter.until-(state.year*12+state.month)} months left; permits entry and survey. Construction still requires a viable surveyed site and does not transfer territory.`):(zh?'城邦须先向当地东道主申请据点许可；许可不保证勘察后可建据点。':'A city must obtain the host court’s outpost charter first; the survey may find no viable camp site.');section.append(charterNote);
  const permit=document.createElement('button');permit.id='wilderness-charter';permit.disabled=!offer.ok;permit.textContent=zh?'申请或续签据点许可 · 最多6国库 / 24个月':'REQUEST OR RENEW OUTPOST CHARTER · UP TO 6 TREASURY / 24 MONTHS';permit.onclick=()=>{const result=requestWildernessCharter(state,id,actor);if(!result.ok)return;refresh();const reply=document.createElement('p');reply.id='wilderness-charter-reply';reply.textContent=result.accepted?(zh?'东道主同意；已支付6国库，许可有效24个月。':'Host accepted; 6 treasury paid for 24 months.'):(zh?'东道主拒绝；已支付2国库使者费用。':'Host refused; 2 treasury courier fee paid.');document.querySelector('#wilderness-charter')?.parentElement?.append(reply)};section.append(permit);
  if(!offer.ok&&offer.reason!=='active'){const reason=document.createElement('p');reason.textContent=({unavailable:zh?'此处无法申请定居据点许可。':'No settlement charter is available here.',distance:zh?'仅可申请本城或相邻战区的荒野地点。':'Only sites in or adjacent to the city theater are eligible.',war:zh?'东道主与本方交战，无法申请。':'The host is at war with the city.',reserved:zh?'东道主已将此处许可给其他城邦。':'The host has chartered this site to another city.',resources:zh?'国库不足。':'Insufficient treasury.'})[offer.reason]||'';section.append(reason)}
 }
 status.textContent=survey?(zh?`本方于 ${survey.month}/${survey.year<0?`${-survey.year} BCE`:survey.year} 完成实地勘察；估计人口 ${w.populationEstimate}。`:`Surveyed by us in ${survey.month}/${survey.year<0?`${-survey.year} BCE`:survey.year}; estimated population ${w.populationEstimate}.`):(zh?'尚无本方实地勘察。荒野可能有人居住；战区法理归属和实际地方治理是不同层次。':'No field survey by us. Wilderness may be inhabited; theater legal title and local administration are separate.');section.append(status);
 if(w.surveyProject?.actor===actor){const progress=document.createElement('p');progress.textContent=zh?`勘察仍需 ${w.surveyProject.remaining} 个月；勘察队离开时暂停。`:`Field survey needs ${w.surveyProject.remaining} more month(s); it pauses if the party leaves.`;section.append(progress)}
 const quote=wildernessSurveyQuote(state,id,actor),button=document.createElement('button');button.id='wilderness-survey';button.disabled=!quote.ok;button.textContent=zh?'派遣勘察队 · 4国库 / 1粮食 / 2个月':'SURVEY · 4 TREASURY / 1 FOOD / 2 MONTHS';button.onclick=()=>{if(startWildernessSurvey(state,id,actor).ok)refresh()};section.append(button);
 if(!quote.ok){const reason=document.createElement('p');reason.textContent=({unavailable:zh?'该地形无法实地勘察。':'This terrain cannot be surveyed in the field.',already_surveyed:zh?'本方已经完成勘察。':'Our survey is complete.',busy:zh?'已有勘察队在执行。':'A survey is already under way.',field_party:zh?'需要一支至少100人的本方驻地队伍。':'A local party of at least 100 soldiers is required.',resources:zh?'国库或粮食不足。':'Insufficient treasury or food.'})[quote.reason]||'';section.append(reason)}
 panel.append(section);
 if(survey&&w.settlement!=='none')renderFootholdPanel({state,entity,actor,language,panel:section,refresh});
}
