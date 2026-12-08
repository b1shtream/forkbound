import test from 'node:test';
import assert from 'node:assert/strict';
import {PAIR,MISSIONS,createGame,act,canBuild,canPrime,nextTargets,expectedBase,templateAt,advice,allCopied,stars} from '../engine.mjs';
function finish(s) {
 let guard=0;
 while(!s.complete&&guard++<300){const tool=advice(s).tool;const t=nextTargets(s,tool)[0];assert.ok(t,`No legal next action: ${tool}`);const result=act(s,tool,t,t.kind==='base'?expectedBase(s,t.row,t.index):undefined);assert.ok(result.ok,result.message);}
 assert.ok(s.complete,'Mission must be completable');return s;
}
for(let m=0;m<MISSIONS.length;m++)test(`Mission ${m+1}: full gameplay produces two complementary all-DNA strands with every nick sealed`,()=>{
 const s=finish(createGame(m,41+m));assert.equal(s.errors,0);assert.equal(stars(s),3);assert.ok(s.cleaned);assert.equal(s.sealed.length,s.seams.length);
 for(let i=0;i<s.config.length;i++){assert.equal(s.top[i].base,PAIR[s.template[i]]);assert.equal(s.bottom[i].base,s.template[i]);assert.equal(s.top[i].type,'dna');assert.equal(s.bottom[i].type,'dna');}
 assert.equal(s.primers.filter(x=>x.row==='top').length,1);
 assert.equal(s.primers.filter(x=>x.row==='bottom').length,Math.ceil(s.config.length/s.config.chunk));
});
test('Both strand growth directions require a primer and an adjacent existing 3-prime end',()=>{
 const s=createGame();act(s,'helicase',{kind:'fork'});
 assert.equal(canBuild(s,'top',0),false);assert.equal(canBuild(s,'bottom',2),false);
 assert.equal(canPrime(s,'top',0),true);assert.equal(canPrime(s,'top',3),false);assert.equal(canPrime(s,'bottom',3),true);assert.equal(canPrime(s,'bottom',0),false);
 act(s,'primase',{kind:'base',row:'top',index:0});act(s,'primase',{kind:'base',row:'bottom',index:3});
 assert.equal(canBuild(s,'top',1),true);assert.equal(canBuild(s,'top',2),false);assert.equal(canBuild(s,'bottom',2),true);assert.equal(canBuild(s,'bottom',1),false);
});
test('Wrong base and inaccessible targets give feedback without changing the DNA',()=>{
 const s=createGame();act(s,'helicase',{kind:'fork'});act(s,'primase',{kind:'base',row:'top',index:0});
 const snapshot=JSON.stringify(s.top);const wrong=Object.keys(PAIR).find(b=>b!==expectedBase(s,'top',1));
 assert.equal(act(s,'polymerase',{kind:'base',row:'top',index:1},wrong).ok,false);assert.equal(JSON.stringify(s.top),snapshot);
 assert.equal(act(s,'polymerase',{kind:'base',row:'top',index:6},'A').ok,false);assert.equal(s.top[6],null);
 assert.equal(act(s,'primase',{kind:'base',row:'bottom',index:0}).ok,false);
 assert.equal(s.errors,3);
});
test('The fork advances only after exposed DNA is copied, preserving one continuous leading start',()=>{
 const s=createGame();act(s,'helicase',{kind:'fork'});assert.equal(act(s,'helicase',{kind:'fork'}).ok,false);assert.equal(s.open,4);
 while(nextTargets(s,'primase').length){act(s,'primase',nextTargets(s,'primase')[0]);}
 while(nextTargets(s,'polymerase').some(t=>t.kind==='base')){const t=nextTargets(s,'polymerase')[0];act(s,'polymerase',t,expectedBase(s,t.row,t.index));}
 assert.equal(act(s,'helicase',{kind:'fork'}).ok,true);assert.equal(s.open,8);assert.equal(canBuild(s,'top',4),true);assert.equal(canPrime(s,'top',4),false);assert.equal(canPrime(s,'bottom',7),true);
});
test('Ligase cannot join before primer replacement; replacement generates correct boundary nicks',()=>{
 const s=createGame();assert.equal(act(s,'ligase',{kind:'seam',id:'bottom-4'}).ok,false);
 while(!allCopied(s)){const tool=advice(s).tool;const t=nextTargets(s,tool)[0];act(s,tool,t,t.kind==='base'?expectedBase(s,t.row,t.index):undefined);}
 assert.equal(act(s,'ligase',{kind:'cleanup'}).ok,false);assert.equal(s.cleaned,false);
 act(s,'polymerase',{kind:'cleanup'});assert.deepEqual(s.seams.map(x=>x.id),['top-1','bottom-3','bottom-4','bottom-7']);
 const t=nextTargets(s,'ligase')[0];act(s,'ligase',t);assert.equal(act(s,'ligase',t).ok,false);
 finish(s);
});
test('Randomized challenge remains solvable across 50 sequences',()=>{for(let seed=1;seed<=50;seed++)finish(createGame(3,seed));});
test('RNA primers use uracil; cleanup replaces RNA U with DNA T',()=>{
 const s=createGame(0,17);act(s,'helicase',{kind:'fork'});act(s,'primase',{kind:'base',row:'top',index:0});assert.equal(templateAt(s,'top',0),'A');assert.equal(s.top[0].base,'U');assert.equal(s.top[0].type,'rna');finish(s);assert.equal(s.top[0].base,'T');assert.equal(s.top[0].type,'dna');
});
test('Seeded replay is repeatable and challenge sequences vary',()=>{assert.deepEqual(createGame(0,17).template,createGame(0,17).template);assert.notDeepEqual(createGame(3,1).template,createGame(3,2).template);});
