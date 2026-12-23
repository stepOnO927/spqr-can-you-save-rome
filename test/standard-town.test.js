import assert from 'node:assert/strict';
import test from 'node:test';
import {standardTownBox,standardPoints,standardLeader,standardOffset} from '../map-lab/standard-town.js';

const box=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
const dot=(x,y)=>box(x-7,y-7,14,14);
for(const [lang,width,x,y,otherX,otherY,w1,w2] of [
 ['zh',390,183,345,206,375,45,70],
 ['en',1440,717,421,740,452,62,73]
])test(lang+' Rubicon opening leaves both settlement names clear of the standards',()=>{
 const view=box(0,70,width,820);
 const a=dot(x,y),b=dot(otherX,otherY);
 const blocked=[box(x-36,y-52,72,50),box(otherX+36,otherY-52,72,50),
  box(otherX-94,otherY+3,78,20)];
 const first=standardTownBox(a,w1,18,view,[...blocked,b]);
 assert.ok(first);
 const second=standardTownBox(b,w2,18,view,[...blocked,a,first]);
 assert.ok(second);
 for(const [name,obstacles] of [[first,[...blocked,b]],[second,[...blocked,a,first]]]){
  assert.ok(name.left>=5&&name.right<=width-5);
  for(const r of obstacles)assert.ok(name.right<=r.left-4||name.left>=r.right+4||name.bottom<=r.top-4||name.top>=r.bottom+4);
 }
});
test('crowding retains only the dot, and a coast at the viewport edge keeps text onscreen',()=>{
 const view=box(0,0,390,810),site=dot(380,240);
 assert.equal(standardTownBox(site,70,18,view,[view]),null);
 assert.ok(standardTownBox(site,70,18,view,[]).right<380);
 assert.equal(standardTownBox(site,0,0,view,[]),null);
});

test('a displaced flag still protects the town at the other end of its leader',()=>{
 const anchor={x:206,y:375},flag={x:278,y:375};
 const markers=[{unitRegion:'italiaN',currentOffset:72,displayPoint:flag,unitPoint:anchor},
  {unitRegion:'unreported',unitPoint:{x:50,y:50}},{displayPoint:{x:0,y:0}}];
 assert.deepEqual(standardPoints(markers,p=>p),[flag,anchor]);
 markers[0].currentOffset=0;
 assert.deepEqual(standardPoints(markers,p=>p),[flag]);
});

test('both directions end at the city, and a third town cannot print across the leader',()=>{
 const line=standardLeader({x:240,y:200},144,72);
 assert.deepEqual(line,{left:96,right:204,top:199,bottom:201});
 assert.deepEqual(standardLeader({x:60,y:200},-144,72),line);
 assert.equal(standardLeader({x:240,y:200},28,72),null);
 const town=dot(186,212),view=box(0,0,390,810);
 const first=standardTownBox(town,65,18,view,[]);
 assert.ok(first.top<200&&first.bottom>200);
 const moved=standardTownBox(town,65,18,view,[line]);
 assert.ok(moved.top>line.bottom+4);
});

test('the opening flag positions do not depend on which Roman army is rendered first',()=>{
 const a={x:708,y:345},b={x:731,y:375};
 for(const order of [[a,b],[b,a]]){
  const placed=[];
  for(const point of order){
   const offset=standardOffset(point,0,order,placed);
   assert.equal(offset,point===a?0:72);
   placed.push({x:point.x+offset,y:point.y});
  }
 }
});

test('cold phone opening fits Ravenna between the pole and fractional Rubicon bounds',()=>{
 const river=box(105.25,375.839,78.06,21.39);
 const pole=box(147.5,314,2,31);
 const name=standardTownBox(dot(183,345),43,18,box(0,58,390,842),
  [river,pole,box(148.5,311,36,31),box(178.5,308,40,32),dot(206,376),box(242.5,345,2,31)]);
 assert.ok(name&&name.bottom<=river.top-4&&name.top>=pole.bottom+4);
});
