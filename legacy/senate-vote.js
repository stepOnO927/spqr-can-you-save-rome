import {claimReward} from './legacy-core.js?v=20261215b';

// Abstract 36-seat civic vote. These are game blocs, not a reconstruction of
// the historical Senate's membership or voting procedure.
import {docketCheckpoint} from './grain-docket.js?v=20261224k';
export const GRAIN_MOTIONS={
 public:{name:['Public grain reserve','公共粮食储备'],weights:{senate:16,people:12,reputation:8},effects:{people:5,senate:2,corruption:-1}},
 contract:{name:['Private grain contract','私人粮食合同'],weights:{senate:16,aristocrats:14,corruption:6},effects:{aristocrats:5,corruption:3,people:-2}},
 audit:{name:['Audit before allocation','分粮前先审计'],weights:{senate:20,reputation:10,integrity:6},effects:{reputation:4,corruption:-3,senate:1}}
};

const clamp=value=>Math.max(0,Math.min(100,Number(value)||0));
export function projectGrainVote(profile,motionId){
 const motion=GRAIN_MOTIONS[motionId];if(!motion)return null;
 const politics=profile.politics||{};
 const yes=Object.entries(motion.weights).reduce((sum,[key,seats])=>sum+Math.round(seats*clamp(key==='integrity'?100-clamp(politics.corruption):politics[key])/100),0);
 return {yes,no:36-yes,passed:yes>=19};
}
export function castGrainVote(profile,motionId){
 if(!profile.decisions?.some(item=>item.id==='grain')||profile.senateVotes?.some(item=>item.id==='grain')||!Object.hasOwn(GRAIN_MOTIONS,motionId))return {ok:false};
 const result=projectGrainVote(profile,motionId),motion=GRAIN_MOTIONS[motionId];
 const effects=result.passed?motion.effects:{senate:-2,reputation:-2};
 for(const [key,delta] of Object.entries(effects))profile.politics[key]=clamp((profile.politics[key]??50)+delta);
 const coins=result.passed&&claimReward(profile,'senate-vote:grain',50)?50:0;
 profile.senateVotes||=[];
 profile.senateVotes.push({...docketCheckpoint(profile),id:'grain',motion:motionId,yes:result.yes,no:result.no,passed:result.passed,effects,coinsClaimed:coins,at:new Date().toISOString()});
 return {ok:true,...result,coins};
}
