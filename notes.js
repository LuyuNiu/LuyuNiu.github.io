// Shared behaviour of the step-by-step notes: stepNote([{t, n, line, on, h}, ...])
// t = button text, n = step name, line = code shown in the panel, on = data-s values to highlight, h = panel content
function stepNote(S){
  let cur=0,autoOpened=false;
  const $=id=>document.getElementById(id),segs=[...document.querySelectorAll('.seg')],box=document.querySelector('.nt-init');
  const pres=[...document.querySelectorAll('.nt-left pre')];
  function show(i){
    cur=Math.max(0,Math.min(S.length-1,i));
    const s=S[cur];
    $('detail').innerHTML='<h2>'+s.t+'：'+s.n+'</h2>'+(s.line?'<div class="line">'+s.line+'</div>':'')+s.h;
    segs.forEach(e=>e.classList.toggle('on',s.on.includes(+e.dataset.s)));
    [...$('steps').children].forEach((b,j)=>b.classList.toggle('on',j===cur));
    $('prev').disabled=cur===0;$('next').disabled=cur===S.length-1;
    // the collapsed __init__ block opens by itself on the steps that explain it
    const inBox=box&&segs.some(e=>e.classList.contains('on')&&box.contains(e));
    if(inBox&&!box.open){box.open=true;autoOpened=true}
    else if(box&&!inBox&&autoOpened){box.open=false;autoOpened=false}
    pres.forEach(reveal);
  }
  // code that does not fit scrolls inside its own box: bring the highlighted part into view
  function reveal(pre){
    const on=segs.filter(e=>e.classList.contains('on')&&pre.contains(e)).map(e=>e.getBoundingClientRect());
    if(!on.length){pre.scrollLeft=0;pre.scrollTop=0;return}
    const p=pre.getBoundingClientRect(),x0=p.left-pre.scrollLeft,y0=p.top-pre.scrollTop;
    const l=Math.min(...on.map(r=>r.left))-x0,r=Math.max(...on.map(r=>r.right))-x0;
    const t=Math.min(...on.map(r=>r.top))-y0,b=Math.max(...on.map(r=>r.bottom))-y0;
    const x=r+16<=pre.clientWidth?0:Math.min(l-16,r+16-pre.clientWidth);
    pre.scrollLeft=x<40?0:x;
    pre.scrollTop=b+16<=pre.clientHeight?0:Math.min(t-16,b+16-pre.clientHeight);
  }
  S.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.t;b.onclick=()=>show(i);$('steps').appendChild(b)});
  // on a phone, long code pushes the panel off screen: after a tap on the code, scroll down to it
  function pick(i){
    show(i);
    const nav=document.querySelector('.nt-nav');
    if(innerWidth<960&&$('detail').getBoundingClientRect().top>innerHeight*.7)scrollTo({top:scrollY+nav.getBoundingClientRect().top-80,behavior:'smooth'});
  }
  segs.forEach(e=>{e.onclick=()=>pick(+e.dataset.s);e.onkeydown=k=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();pick(+e.dataset.s)}}});
  $('prev').onclick=()=>show(cur-1);$('next').onclick=()=>show(cur+1);
  addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1)});
  show(0);
}
