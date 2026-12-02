// UI/UX batch, upload 2: "what next" helpers, lesson reading bar, term-underline switch.

// ── Continue lesson ──────────────────────────────────────────────────────────
var LAST_LESSON_KEY='cma-last-lesson';
function rememberLesson(id){ try{ localStorage.setItem(LAST_LESSON_KEY,id); }catch(_){} }
// The lesson to continue: the last one opened if unfinished, otherwise the next
// unfinished lesson after it, otherwise the first unfinished lesson.
function continueTarget(){
  const all=[];
  S.forEach(sec=>sec.lessons.forEach(l=>all.push({sec,l})));
  let last=null;
  try{ last=localStorage.getItem(LAST_LESSON_KEY); }catch(_){}
  if(!last){ const d=STATE.progress.done||[]; last=d.length?d[d.length-1]:null; }
  const at=all.findIndex(x=>x.l.id===last);
  const order=at>=0?all.slice(at).concat(all.slice(0,at)):all;
  const hit=order.find(x=>!lessonDone(x.l.id));
  if(!hit)return null;
  return {sec:hit.sec,lesson:hit.l,started:(STATE.progress.done||[]).length>0||hit.l.id===last};
}
function openLesson(secId,lessonId){
  try{ track('continue_card_click',{lesson_id:lessonId}); }catch(_){}
  navTo('study');
  studyGo(secId,lessonId);
}
function continueCardHTML(){
  const t=continueTarget();
  if(!t){
    return `<div class="card continue-card"><div class="continue-kicker">ALL LESSONS COMPLETED</div>
      <div class="continue-title">Keep it fresh with practice questions</div>
      <button class="btn continue-btn" onclick="navTo('quiz-mode-select')">Go to Practice</button></div>`;
  }
  return `<div class="card continue-card">
    <div class="continue-kicker" style="color:${t.sec.strong}">${t.started?'CONTINUE':'START HERE'} · ${esc(t.sec.title.toUpperCase())}</div>
    <div class="continue-title">${esc(t.lesson.title)}</div>
    ${t.lesson.dur?`<div class="continue-meta">${esc(t.lesson.dur)}</div>`:''}
    <button class="btn continue-btn" onclick="openLesson(${t.sec.id},'${t.lesson.id}')">${t.started?'Continue lesson':'Start first lesson'}</button>
  </div>`;
}

// ── Quiz suggestions ─────────────────────────────────────────────────────────
// First lesson without a quiz score; finished lessons come first.
function nextUnitQuiz(secId){
  const scores=STATE.progress.lessonScores||{};
  const list=[];
  S.forEach(sec=>{ if(secId&&sec.id!==secId)return; sec.lessons.forEach(l=>{ if(!l.outOfScope&&!scores[l.id])list.push({sec,l}); }); });
  const done=list.filter(x=>lessonDone(x.l.id));
  return done.length?{sec:done[done.length-1].sec,lesson:done[done.length-1].l,finished:true}
    :(list.length?{sec:list[0].sec,lesson:list[0].l,finished:false}:null);
}
// One recommended action for the Practice page. Paused quizzes and due reviews
// already have their own cards at the top, so nothing extra is shown then.
function hasPendingPractice(){
  try{
    if(srDueList().length)return true;
    return ['all',1,2,3,4,5,6,'weak','sr','bm'].some(sc=>{const d=sdRead('qm:'+sc);return !!(d&&d.items);});
  }catch(_){ return false; }
}
function recommendedPracticeHTML(){
  try{
    if(hasPendingPractice())return '';
    const card=(title,text,label,action)=>`<div class="card next-card">
      <div class="next-kicker">RECOMMENDED NEXT</div>
      <div class="next-title">${title}</div><div class="next-text">${text}</div>
      <button class="btn next-btn" onclick="${action}">${label}</button></div>`;
    const weak=readinessData().weak;
    if(weak.length){
      return card('🎯 Practise your weak topics',
        `${weak.length} unit${weak.length>1?'s':''} below 70%. Lowest: ${esc(weak[0].title)} (${weak[0].pct}%).`,
        'Start weak-topics practice','startWeakPractice()');
    }
    const n=nextUnitQuiz();
    if(!n)return '';
    return card(n.finished?'Test the lesson you finished':'Take your next unit quiz',
      `${esc(n.sec.title)} · ${esc(n.lesson.title)}`,'Start unit quiz',`doLessonQuiz('${n.lesson.id}')`);
  }catch(_){ return ''; }
}

// ── Lesson reading bar ───────────────────────────────────────────────────────
function updateReadBar(){
  const bar=document.getElementById('read-bar-fill');
  const area=document.getElementById('lesson-print-area');
  if(!bar||!area)return;
  const box=area.closest('.scroll-area');
  if(!box)return;
  const span=box.scrollHeight-box.clientHeight;
  const p=span<=0?1:Math.min(1,Math.max(0,box.scrollTop/span));
  bar.style.width=Math.round(p*100)+'%';
}
document.addEventListener('scroll',updateReadBar,{capture:true,passive:true});
document.addEventListener('click',()=>setTimeout(updateReadBar,250),true);

// ── Term underlines (on by default) ──────────────────────────────────────────
var TERM_LINES_KEY='cma-term-lines';
function termLinesOn(){ try{ return localStorage.getItem(TERM_LINES_KEY)!=='0'; }catch(_){ return !document.documentElement.classList.contains('no-term-lines'); } }
function applyTermLines(on){ document.documentElement.classList.toggle('no-term-lines',!on); }
function toggleTermLines(){
  const on=document.documentElement.classList.contains('no-term-lines');
  try{ localStorage.setItem(TERM_LINES_KEY,on?'1':'0'); }catch(_){}
  applyTermLines(on);
  const b=document.getElementById('term-switch');
  if(b)b.classList.toggle('on',on);
  try{ track('term_lines',{on:on?1:0}); }catch(_){}
}
function termSwitchHTML(){
  return `<button id="term-switch" class="term-switch no-print${termLinesOn()?' on':''}" onclick="toggleTermLines()">
    <span>Underline key terms</span><span class="term-knob"></span></button>`;
}
applyTermLines(termLinesOn());
