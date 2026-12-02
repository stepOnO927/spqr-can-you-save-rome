import {visiblePersonalRelationships} from './character-ui.js?v=world-main-merge-1';
import {visiblePersonName} from '../person-knowledge.js?v=world-main-merge-1';
import {campaignYear} from '../campaign-date.js?v=world-main-merge-1';

// Build the overview from the same viewer-filtered records as person dossiers.
// In particular, foreign live trust and unobserved meetings never enter it.
export function visibleSocialLinks(state){
 const viewer=state.player,links=[];
 for(const person of Object.values(state.world?.characters||{})){
  if(person.faction!==viewer||person.missing)continue;
  for(const row of visiblePersonalRelationships(state,person.id,true)){
   if(row.kind==='own'&&person.id>row.other)continue;
   if(!visiblePersonName(state,viewer,person.id)||!visiblePersonName(state,viewer,row.other))continue;
   links.push({from:person.id,to:row.other,...row});
  }
 }
 return links.sort((a,b)=>a.kind===b.kind?(a.kind==='contact'?(b.year*12+b.month)-(a.year*12+a.month):b.trust-a.trust):a.kind==='own'?-1:1);
}

export function renderSocialNetwork({root,state,language,onPerson}){
 const zh=language==='zh',links=visibleSocialLinks(state),name=id=>visiblePersonName(state,state.player,id)?.[zh?1:0]||(zh?'姓名未记录':'Unrecorded name');
 root.replaceChildren();
 const note=document.createElement('p');note.className='battle-note';note.textContent=zh?'本方人物间显示内部记录的信任；跨国连线只显示已送达的个人会面，不代表外国人物现在的立场。':'Own-court links show recorded trust. Foreign links show only delivered personal meetings, not a foreign person’s current stance.';root.append(note);
 for(const [kind,title,empty] of [['own',zh?'本方人物关系':'OWN COURT RELATIONSHIPS',zh?'暂无可见的本方个人关系。':'No own-court relationships are visible.'],['contact',zh?'跨国个人联系':'INTERNATIONAL PERSONAL CONTACTS',zh?'暂无已送达的跨国会面记录。':'No delivered international meetings are recorded.']]){
  const section=document.createElement('section');section.className='help-list social-network-group';const heading=document.createElement('strong');heading.textContent=title;section.append(heading);
  const rows=links.filter(link=>link.kind===kind);
  if(!rows.length){const p=document.createElement('p');p.textContent=empty;section.append(p)}
  for(const link of rows){
   const p=document.createElement('p'),from=document.createElement('button'),to=document.createElement('button');
   from.type=to.type='button';from.className=to.className='identity-focus-map';from.textContent=name(link.from);to.textContent=name(link.to);
   from.onclick=()=>onPerson(link.from);to.onclick=()=>onPerson(link.to);
   p.append(from,document.createTextNode(' ↔ '),to,document.createTextNode(kind==='own'?(zh?` · 内部信任 ${link.trust}`:` · recorded trust ${link.trust}`):(zh?` · 会面 ${link.month}/${campaignYear(link.year)} · 联系加成 ${link.credit}/10`:` · met ${link.month}/${campaignYear(link.year)} · contact credit ${link.credit}/10`)));
   section.append(p);
  }
  root.append(section);
 }
}
