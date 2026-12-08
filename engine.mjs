export const PAIR = {A:'T', T:'A', G:'C', C:'G'};
export const MISSIONS = [
  {name:'First fork', subtitle:'Learn the enzyme powers', length:8, chunk:4, guided:true, tag:'GUIDED EXPEDITION'},
  {name:'Fragment forest', subtitle:'Master the lagging strand', length:12, chunk:4, guided:false, tag:'MISSION 02'},
  {name:'The great copy', subtitle:'Lead the whole enzyme crew', length:16, chunk:4, guided:false, tag:'MISSION 03'},
  {name:'Wild-type run', subtitle:'New DNA. Smaller fragments.', length:18, chunk:3, guided:false, tag:'REMIX CHALLENGE'}
];
export function createGame(mission=0, seed=17) {
  const config=MISSIONS[mission]; let rng=seed>>>0;
  const template=Array.from({length:config.length},()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 'ATGC'[rng>>>30];});
  return {mission, config, template, open:0, top:Array(config.length).fill(null), bottom:Array(config.length).fill(null), primers:[], cleaned:false, seams:[], sealed:[], errors:0, actions:0, complete:false, last:''};
}
export function templateAt(s,row,i) {return row==='top'?s.template[i]:PAIR[s.template[i]];}
export function expectedBase(s,row,i) {return PAIR[templateAt(s,row,i)];}
function segment(s,i) {return {start:Math.floor(i/s.config.chunk)*s.config.chunk,end:Math.min(s.config.length,(Math.floor(i/s.config.chunk)+1)*s.config.chunk)};}
export function canPrime(s,row,i) {
  if(i<0||i>=s.open||s[row][i]||s.cleaned)return false;
  return row==='top'?i===0:i===segment(s,i).end-1;
}
export function canBuild(s,row,i) {
  if(i<0||i>=s.open||s[row][i]||s.cleaned)return false;
  if(row==='top')return i>0&&!!s.top[i-1];
  const {end}=segment(s,i); return i<end-1&&!!s.bottom[i+1];
}
export function allCopied(s) {return s.open===s.config.length&&s.top.every(Boolean)&&s.bottom.every(Boolean);}
export function chunkCopied(s) {return s.open>0&&s.top.slice(0,s.open).every(Boolean)&&s.bottom.slice(0,s.open).every(Boolean);}
export function nextTargets(s,tool) {
  if(s.complete)return [];
  if(tool==='helicase')return s.open<s.config.length&&(s.open===0||chunkCopied(s))?[{kind:'fork',index:s.open}]:[];
  if(tool==='ligase')return s.cleaned?s.seams.filter(x=>!s.sealed.includes(x.id)).map(x=>({...x,kind:'seam'})):[];
  if(tool==='polymerase'&&allCopied(s)&&!s.cleaned)return [{kind:'cleanup'}];
  const result=[];
  for(const row of ['top','bottom'])for(let i=0;i<s.open;i++)if(tool==='primase'?canPrime(s,row,i):tool==='polymerase'&&canBuild(s,row,i))result.push({kind:'base',row,index:i});
  return result;
}
export function advice(s) {
  if(s.complete)return {tool:'ligase',text:'Two DNA molecules, each with one original strand and one new strand. That is semiconservative replication.'};
  if(s.open===0)return {tool:'helicase',text:'Open the fork with Helix. Helicase separates the paired DNA strands.'};
  if(allCopied(s)&&!s.cleaned)return {tool:'polymerase',text:'The letters are copied! Call primer cleanup to replace the temporary RNA with DNA.'};
  if(s.cleaned)return {tool:'ligase',text:'Switch to Liga and seal the glowing nicks in the sugar–phosphate backbone.'};
  if(nextTargets(s,'primase').length)return {tool:'primase',text:s.top[0]?'The fork moved. The lagging strand needs a fresh RNA primer at the right end of this fragment.':'Pip places RNA primers: one to start the leading strand, and one for each lagging fragment.'};
  if(nextTargets(s,'polymerase').length)return {tool:'polymerase',text:'Build with Polly. Match A–T and G–C. Add DNA to each growing 3′ end: rightward on top, leftward below.'};
  return {tool:'helicase',text:'This region is copied. Open the next section with Helix; the leading strand keeps its original start.'};
}
export function act(s,tool,target,base) {
  function fail(message){s.errors++;s.last=message;return {ok:false,message};}
  if(s.complete)return {ok:false,message:'Mission complete. Start another expedition!'};
  if(!target)return fail('Choose a site in the DNA workspace.');
  if(target.kind==='fork') {
    if(tool!=='helicase')return fail('Helicase opens the fork. Select Helix first.');
    if(!nextTargets(s,tool).length)return fail('Copy the exposed region before advancing the fork.');
    s.open=Math.min(s.config.length,s.open+s.config.chunk);
    s.last='Fork opened! The original strands are now templates for new DNA.';
  } else if(target.kind==='cleanup') {
    if(tool!=='polymerase'||!allCopied(s)||s.cleaned)return fail('Finish copying both strands before primer cleanup.');
    s.cleaned=true;
    for(const {row,index} of s.primers){s[row][index]={base:expectedBase(s,row,index),type:'dna'};}
    // Every boundary involving a removed primer, plus every fragment boundary,
    // leaves a nick. The rightmost lagging primer is at a free molecule end.
    const add=(row,index)=>{const id=`${row}-${index}`;if(!s.seams.some(x=>x.id===id))s.seams.push({row,index,id});};
    add('top',1);
    for(const p of s.primers.filter(p=>p.row==='bottom')){
      if(p.index>0)add('bottom',p.index);
      if(p.index+1<s.config.length)add('bottom',p.index+1);
    }
    s.last='Cleanup team: RNA removed, DNA filled in. Ligase must seal the remaining nicks.';
  } else if(target.kind==='seam') {
    if(tool!=='ligase')return fail('Liga seals the backbone. Select ligase first.');
    if(!s.cleaned)return fail('RNA primers must be replaced with DNA before sealing.');
    const seam=s.seams.find(x=>x.id===target.id);
    if(!seam||s.sealed.includes(seam.id))return fail('That join is already sealed. Find a glowing nick.');
    s.sealed.push(seam.id);s.last='Nick sealed! The DNA backbone is continuous here.';
    if(s.sealed.length===s.seams.length){s.complete=true;s.last='Replication complete! Each daughter DNA has one original strand and one newly built strand.';}
  } else if(target.kind==='base') {
    const {row,index}=target;
    if(!['top','bottom'].includes(row)||index<0||index>=s.config.length)return fail('Choose a DNA tile.');
    if(index>=s.open)return fail('This DNA is still paired. Open it with helicase first.');
    if(s[row][index])return fail(s[row][index].type==='rna'?'This is an RNA primer. Keep extending from its 3′ end.':'This site is already copied.');
    if(tool==='primase'){
      if(!canPrime(s,row,index))return fail(row==='top'?'The leading strand needs just one initial primer at its left end.':'Place this fragment’s primer at the rightmost exposed site: its 5′ start.');
      const dnaBase=expectedBase(s,row,index);
      s[row][index]={base:dnaBase==='T'?'U':dnaBase,type:'rna'};s.primers.push({row,index});
      s.last='RNA primer placed. Polymerase can now extend its 3′ end with DNA.';
    }else if(tool==='polymerase'){
      if(!canBuild(s,row,index))return fail('Polymerase needs an existing 3′ end. Place a primer, then extend one adjacent site at a time.');
      if(base!==expectedBase(s,row,index))return fail(`${templateAt(s,row,index)} pairs with ${expectedBase(s,row,index)}. Choose ${expectedBase(s,row,index)} for this template.`);
      s[row][index]={base,type:'dna'};s.last=`${base} paired with ${templateAt(s,row,index)}. New DNA grows 5′ to 3′ ${row==='top'?'toward the fork':'away from the fork'}.`;
    }else return fail(tool==='ligase'?'Ligase joins DNA; it does not add bases.':'Helicase works at the fork. Select Pip or Polly to build here.');
  }else return fail('Choose an active site.');
  s.actions++;return {ok:true,message:s.last,complete:s.complete};
}
export function stars(s) {return s.errors===0?3:s.errors<=4?2:1;}
