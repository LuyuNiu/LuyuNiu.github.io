// LeetCode Hot 100: progress (kept only in this browser), tracker page, step-by-step code
(function(){
'use strict';
var KEY='lc100',GAP=[1,3,7,14,30],$=function(id){return document.getElementById(id)};
var T=function(en,zh){return '<span class="en">'+en+'</span><span class="zh">'+zh+'</span>'};

// ---------- dates: always the local day, written 2026-12-22 ----------
function str(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function today(){return str(new Date())}
function real(s){if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return false;var a=s.split('-');return str(new Date(+a[0],a[1]-1,+a[2]))===s}
function plus(s,n){var a=s.split('-');return str(new Date(+a[0],a[1]-1,+a[2]+n))}
function days(a,b){var x=a.split('-'),y=b.split('-');return Math.round((Date.UTC(+y[0],y[1]-1,+y[2])-Date.UTC(+x[0],x[1]-1,+x[2]))/864e5)}
function nice(s){var a=s.split('-');return T(s,+a[1]+' 月 '+ +a[2]+' 日')}

// ---------- progress: {"1":{"first":"2026-12-22","reviews":["2026-12-23"]}} ----------
function clean(p){
  var out={};
  if(p&&typeof p==='object')Object.keys(p).forEach(function(n){
    var r=p[n];
    if(/^[1-9]\d{0,4}$/.test(n)&&r&&real(r.first))out[n]={first:r.first,reviews:(Array.isArray(r.reviews)?r.reviews:[]).filter(real).sort()};
  });
  return out;
}
function load(){try{return clean((JSON.parse(localStorage.getItem(KEY))||{}).p)}catch(e){return {}}}
var works=true,P=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify({v:1,p:P}))}catch(e){works=false}draw()}
// next review day; null = all five reviews are finished
function due(r){return r.reviews.length<GAP.length?plus(r.reviews.length?r.reviews[r.reviews.length-1]:r.first,GAP[r.reviews.length]):null}
function isDue(n){var d=P[n]&&due(P[n]);return !!d&&d<=today()}

// ---------- the buttons of one problem ----------
var asking=null;
function ctl(el){
  var n=el.dataset.n,r=P[n],s;
  if(asking===n){
    el.innerHTML='<span class="st">'+T('This deletes the record of this problem, with '+r.reviews.length+' review(s).','会删掉这道题的记录，包括 '+r.reviews.length+' 次复习。')+'</span><button type="button" data-a="clear">'+T('Delete','确定删掉')+'</button><button type="button" data-a="keep">'+T('Cancel','取消')+'</button>';
    return;
  }
  if(!r)s='';
  else{
    var d=due(r);
    s=T('Done ','做过：')+nice(r.first)+' · '+T('reviewed '+r.reviews.length+'×','复习 '+r.reviews.length+' 次')+' · '+
      (!d?T('all 5 reviews finished','5 次复习都完成了'):d<=today()?'<b>'+T('review today','今天该复习')+'</b>':T('next ','下次：')+nice(d));
  }
  el.innerHTML='<button type="button" data-a="todo" class="'+(r?'':'on')+'" aria-pressed="'+!r+'">'+T('Not done','没做')+'</button>'+
    '<button type="button" data-a="done" class="'+(r?'on':'')+'" aria-pressed="'+!!r+'">'+T('Done','做过')+'</button>'+
    '<button type="button" data-a="again"'+(r?'':' disabled')+'>'+T('Reviewed again','又复习了一次')+'</button>'+
    (r&&r.reviews.length?'<button type="button" data-a="undo">'+T('Undo last review','撤销上次复习')+'</button>':'')+
    (s?'<span class="st">'+s+'</span>':'');
}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-a]');if(!b)return;
  var box=b.closest('[data-n]'),n=box.dataset.n,a=b.dataset.a,r=P[n];
  if(a==='todo'){if(!r)return;if(r.reviews.length){asking=n;draw()}else{delete P[n];save()}}
  else if(a==='clear'){asking=null;delete P[n];save()}
  else if(a==='keep'){asking=null;draw()}
  else if(a==='done'){if(!r){P[n]={first:today(),reviews:[]};save()}}
  else if(a==='again'&&r){r.reviews.push(today());r.reviews.sort();save()}
  else if(a==='undo'&&r){r.reviews.pop();save()}
  // the buttons were drawn again: give the keyboard focus back
  if(document.contains(box)){var f=box.querySelector('[data-a="'+(a==='todo'&&asking?'keep':a)+'"]')||box.querySelector('button');if(f)f.focus({preventScroll:true})}
});

// ---------- tracker page ----------
var rows=[].slice.call(document.querySelectorAll('.lc-row'));
function summary(){
  var known=rows.map(function(r){return r.dataset.n}),done=known.filter(function(n){return P[n]}),rev=done.filter(function(n){return P[n].reviews.length}),
    total=rev.reduce(function(s,n){return s+P[n].reviews.length},0),dues=known.filter(isDue).sort(function(a,b){return due(P[a])<due(P[b])?-1:due(P[a])>due(P[b])?1:0});
  $('lc-fill').style.width=done.length+'%';
  $('s-done').textContent=done.length;$('s-rev').textContent=rev.length;$('s-due').textContent=dues.length;
  $('s-revn').innerHTML=total?T('('+total+' reviews in total)','（一共 '+total+' 次）'):'';
  $('due').innerHTML=dues.length?'':'<p class="lc-small">'+(done.length?T('Nothing is due today.','今天没有要复习的题。'):T('Mark a problem as done, and it will show up here the next day.','把一道题标成“做过”，第二天它就会出现在这里。'))+'</p>';
  dues.forEach(function(n){
    var row=$('p'+n),late=days(due(P[n]),today()),d=document.createElement('div'),link=row.querySelector('a.has');
    d.className='lc-row due';d.dataset.n=n;
    d.innerHTML='<span class="lc-no">'+n+'</span><div class="lc-ttl"><a href="'+(link?link.getAttribute('href'):'#p'+n)+'">'+row.querySelector('.lc-ttl .nm').innerHTML+'</a><div class="lc-meta">'+
      T('review '+(P[n].reviews.length+1)+' of 5','第 '+(P[n].reviews.length+1)+' 次复习')+(late?'<span>'+T(late+' day(s) late','晚了 '+late+' 天')+'</span>':'')+'</div></div><div class="lc-ctl"><button type="button" data-a="again">'+T('Reviewed again','又复习了一次')+'</button></div>';
    $('due').appendChild(d);
  });
  document.querySelectorAll('.lc-cat').forEach(function(c){c.querySelector('.cd').textContent=[].filter.call(c.querySelectorAll('.lc-row'),function(r){return P[r.dataset.n]}).length});
}
function filter(){
  var st=$('f-st').value,d=$('f-d').value,c=$('f-c').value,q=$('f-q').value.trim().toLowerCase(),shown=0;
  rows.forEach(function(r){
    var n=r.dataset.n,ok=(!d||r.dataset.d===d)&&(!c||r.dataset.c===c)&&(!q||r.dataset.q.indexOf(q)>=0)&&(!st||(st==='todo'?!P[n]:st==='done'?!!P[n]:isDue(n)));
    r.hidden=!ok;if(ok)shown++;
  });
  document.querySelectorAll('.lc-cat').forEach(function(s){s.hidden=!s.querySelector('.lc-row:not([hidden])')});
  $('f-n').textContent=shown;$('f-none').hidden=shown>0;
}
function reset(){['f-st','f-d','f-c','f-q'].forEach(function(i){$(i).value=''});filter()}
function draw(){
  document.querySelectorAll('.lc-ctl[data-n]').forEach(ctl);
  if(!rows.length)return;
  rows.forEach(function(r){r.classList.toggle('due',isDue(r.dataset.n))});
  summary();filter();$('lc-off').hidden=works;
}
if(rows.length){
  ['f-st','f-d','f-c'].forEach(function(i){$(i).onchange=filter});$('f-q').oninput=filter;$('f-x').onclick=reset;
  var jump=function(){var r=/^#p\d+$/.test(location.hash)&&$(location.hash.slice(1));if(r&&r.hidden){reset();r.scrollIntoView()}};
  addEventListener('hashchange',jump);
  document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#p"]');if(a&&a.getAttribute('href')===location.hash)jump()});
  // backup
  var ask=$('ask'),say=function(h){ask.hidden=false;ask.innerHTML=h};
  $('b-out').onclick=function(){
    var a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({app:KEY,v:1,exported:today(),p:P},null,1)],{type:'application/json'}));
    a.href=u;a.download='leetcode-progress-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1e3);
    say(T('Saved a file with '+Object.keys(P).length+' problem(s).','已经导出，文件里有 '+Object.keys(P).length+' 道题的记录。'));
  };
  $('b-in').onclick=function(){$('b-file').click()};
  $('b-file').onchange=function(){
    var f=this.files[0];this.value='';if(!f)return;
    f.text().then(function(s){
      var o=JSON.parse(s);if(!o||o.app!==KEY||!o.p||typeof o.p!=='object')throw 0;
      var all=clean(o.p),N={};rows.forEach(function(r){var n=r.dataset.n;if(all[n])N[n]=all[n]});
      var k=Object.keys(N).length,m=Object.keys(P).length;
      say(T('The file has '+k+' problem(s). This browser has '+m+'.','文件里有 '+k+' 道题的记录，这个浏览器里有 '+m+' 道。')+
        '<br>'+T('Merge keeps both. Replace throws away what is here now.','合并：两边都留着。覆盖：现在这里的记录会被删掉，换成文件里的。')+
        '<br><button type="button" id="i-m">'+T('Merge','合并')+'</button><button type="button" id="i-r">'+T('Replace','覆盖')+'</button><button type="button" id="i-c">'+T('Cancel','取消')+'</button>');
      var ok=function(){asking=null;save();say(T('Imported.','导入好了。'))};
      $('i-m').onclick=function(){Object.keys(N).forEach(function(n){P[n]=P[n]?merge(P[n],N[n]):N[n]});ok()};
      $('i-r').onclick=function(){P=N;ok()};
      $('i-c').onclick=function(){ask.hidden=true};
    }).catch(function(){say(T('This is not a progress file from this page. Nothing changed.','这不是从这个页面导出的进度文件，什么都没有改。'))});
  };
}
// same problem on both sides: earliest first day, every review day of both (a day in both files counts once)
function merge(a,b){
  var c={},out=[];
  [a,b].forEach(function(r){var k={};r.reviews.forEach(function(d){k[d]=(k[d]||0)+1});Object.keys(k).forEach(function(d){c[d]=Math.max(c[d]||0,k[d])})});
  Object.keys(c).sort().forEach(function(d){for(var i=0;i<c[d];i++)out.push(d)});
  return {first:a.first<b.first?a.first:b.first,reviews:out};
}
function again(){P=load();draw()}  // another tab changed something, or a new day began
addEventListener('storage',function(e){if(e.key===KEY||e.key===null)again()});
addEventListener('pageshow',function(e){if(e.persisted)again()});
document.addEventListener('visibilitychange',function(){if(!document.hidden&&works)again()});
try{localStorage.setItem(KEY+'-t','1');localStorage.removeItem(KEY+'-t')}catch(e){works=false}
draw();

// ---------- short page: the full problem, English and Chinese each with its own button; both on = side by side ----------
var full=[].slice.call(document.querySelectorAll('[data-full]'));
function fullText(b,on){
  b.setAttribute('aria-expanded',on);
  var open=full.filter(function(x){return x.getAttribute('aria-expanded')==='true'}),box=$('problem');
  box.hidden=!open.length;
  full.forEach(function(x){box.classList.toggle('no-'+x.dataset.full,open.indexOf(x)<0)});
}
full.forEach(function(b){b.onclick=function(){fullText(b,b.getAttribute('aria-expanded')!=='true')}});

// ---------- a link to something inside a closed box opens the box ----------
function reveal(){
  var e=location.hash.length>1&&$(decodeURIComponent(location.hash.slice(1))),shut=false;
  if(e&&e.hidden&&full.length&&e.id==='problem'){full.forEach(function(b){fullText(b,true)});shut=true}
  for(var p=e&&e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open)p.open=shut=true;
  if(shut)e.scrollIntoView({behavior:'instant'});
}
addEventListener('hashchange',reveal);reveal();

// ---------- step-by-step code on a write-up page ----------
// long page: every step has t, n, h and a button in #steps. short page: say (one sentence), h, and only a counter
var data=$('lc-steps');if(!data)return;
var S=JSON.parse(data.textContent),cur=0,code=$('code'),segs=[].slice.call(code.querySelectorAll('.seg')),bar=$('steps');
function show(i){
  cur=Math.max(0,Math.min(S.length-1,i));
  var s=S[cur];
  $('detail').innerHTML=(s.say?'<p class="say">'+s.say+'</p>':'<h2>'+s.t+'：'+s.n+'</h2>')+s.h;
  segs.forEach(function(e){e.classList.toggle('on',s.on.indexOf(+e.dataset.s)>=0)});
  if(!bar)$('count').textContent=(cur+1)+' / '+S.length;
  else [].forEach.call(bar.children,function(b,j){b.classList.toggle('on',j===cur);if(j===cur)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  $('prev').disabled=cur===0;$('next').disabled=cur===S.length-1;
  // code that does not fit scrolls in its own box: bring the highlighted lines into view
  var on=segs.filter(function(e){return e.classList.contains('on')}),p=code.getBoundingClientRect();
  if(!on.length||code.scrollHeight<=code.clientHeight+1)return;
  var y=p.top-code.scrollTop,t=on[0].getBoundingClientRect().top-y,b=on[on.length-1].getBoundingClientRect().bottom-y;
  if(t<code.scrollTop||b>code.scrollTop+code.clientHeight)code.scrollTop=Math.max(0,t-16);
}
// a line can run in many steps: go to the next step that runs it, then start over from the first one
function pick(line){
  var hit=S.map(function(s,i){return s.on.indexOf(line)>=0?i:-1}).filter(function(i){return i>=0}),nx=hit.filter(function(i){return i>cur});
  show(nx.length?nx[0]:hit[0]);
  if(!bar){if(innerWidth<960&&$('detail').getBoundingClientRect().top<70)$('detail').scrollIntoView({behavior:'smooth'})}
  else if(innerWidth<960&&$('detail').getBoundingClientRect().top>innerHeight*.7)scrollTo({top:scrollY+$('prev').getBoundingClientRect().top-80,behavior:'smooth'});
}
if(bar)S.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.textContent=s.t;b.onclick=function(){show(i)};bar.appendChild(b)});
segs.forEach(function(e){e.onclick=function(){pick(+e.dataset.s)};e.onkeydown=function(k){if(k.key==='Enter'||k.key===' '){k.preventDefault();pick(+e.dataset.s)}}});
$('prev').onclick=function(){show(cur-1)};$('next').onclick=function(){show(cur+1)};
addEventListener('keydown',function(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1);
});
show(0);
})();
