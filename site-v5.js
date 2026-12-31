'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const selected = (selector,node) => all(selector).forEach(b=>b.setAttribute('aria-pressed',String(node===b)));
  const header = $('header'), mobile = $('.menu-toggle');
  const closeMenu = () => {header.classList.remove('open');mobile.setAttribute('aria-expanded','false');};
  mobile.onclick = () => mobile.setAttribute('aria-expanded',String(header.classList.toggle('open')));
  document.addEventListener('click',e=>{if(!mobile.contains(e.target))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
  function scrollHeader(){header.classList.toggle('solid',scrollY>38);}
  addEventListener('scroll',scrollHeader,{passive:true});
  scrollHeader();

  const modal = $('#caseDialog'), player = $('#player'), preview = $('#preview');
  const motion = $('#motion'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches, visible = false, pick = 0;
  function motionState() {
    motion.setAttribute('aria-label',motion.title = (paused?'Play':'Pause')+' preview');
    motion.classList.toggle('paused',paused);
  }
  function sync() {
    motionState();
    if(!visible||paused||document.hidden||modal.open){preview.pause();return;}
    const key = preview.dataset.preview;
    if(preview.dataset.loaded!==key){
      preview.src = 'media/hero/'+key+'.mp4';
      preview.dataset.loaded = key;
      preview.muted = true;
    }
    preview.play().catch(e=>{if(e.name!=='AbortError'&&visible&&!modal.open){paused=true;motionState();}});
  }
  function feature(i) {
    pick = (i+3)%3;
    const [key,cover,title,category] = catalog.features[pick];
    preview.pause();
    preview.removeAttribute('src');
    preview.poster = 'media/'+cover+'.jpg';
    preview.dataset.preview = key;
    delete preview.dataset.loaded;
    preview.load();
    $('#reelName').textContent = title;
    $('#reelNo').textContent = '0'+(pick+1)+' / 03  ·  '+category;
    $('#watch small').textContent = catalog.cases[key].duration;
    selected('[data-pick]',all('[data-pick]')[pick]);
    sync();
  }
  all('[data-pick]').forEach((b,i)=>b.onclick=()=>feature(i));
  all('[data-delta]').forEach(b=>b.onclick=()=>feature(pick+Number(b.dataset.delta)));
  if($('#watch')) $('#watch').onclick=()=>show(catalog.features[pick][0]);
  motion.onclick=()=>{paused=!paused;sync();};
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe($('.hero'));
  reduce.addEventListener('change',e=>{paused=e.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',()=>{preview.pause();player.pause();});

  let group='all', expanded=!$('#expand');
  function filter(){
    let n=0;
    all('.project').forEach((el,i)=>{
      el.hidden=group==='all'?!expanded&&i>=6:group!==el.dataset.kind;
      if(!el.hidden)n++;
    });
    if($('#expand')){
      $('#expand').hidden=group!=='all';
      $('#expand').textContent=expanded?'Show featured six ↑':'View all 12 projects ↓';
      $('#expand').setAttribute('aria-expanded',String(expanded));
    }
    $('#count').textContent=n+' of 12 projects';
  }
  all('[data-filter]').forEach(b=>b.onclick=()=>{
    group=b.dataset.filter;
    selected('[data-filter]',b);
    filter();
  });
  if($('#expand'))$('#expand').onclick=()=>{
    expanded=!expanded; filter();
    if(!expanded)$('#work').scrollIntoView();
  };

  let current='',cut='',moment=0;
  const currentUrl = () => {
    const url=new URL(location.href);
    url.search='';
    url.hash='';
    if(current) {
      url.searchParams.set('case',current);
      if(current==='shape')url.searchParams.set('cut',cut);
      if(moment)url.searchParams.set('t',moment);
    }
    return url;
  };
  function replaceLink(){
    if(location.protocol==='file:')return;
    const url=currentUrl();
    const here=new URL(location.href);
    for(const key of ['case','cut','t']) {
      here.searchParams.delete(key);
      if(url.searchParams.has(key))here.searchParams.set(key,url.searchParams.get(key));
    }
    history.replaceState(null,'',here.href);
  }
  function show(key,version,start=0,auto=false){
    const c=catalog.cases[key];
    if(!Object.hasOwn(catalog.cases,key))return;
    current=key;
    cut=key==='shape'&&version==='after'?'after':c.video;
    moment=key==='mower'&&[3,14,20].includes(Number(start))?Number(start):0;
    $('#caseType').textContent=catalog.names[c.category]+' / '+c.type;
    $('#caseName').textContent=c.name;
    $('#question').textContent=c.ask;
    $('#idea').textContent=c.idea;
    $('#proof').textContent=c.proof;
    $('.cutswitch').hidden=key!=='shape';
    $('.moments').hidden=key!=='mower';
    selected('[data-version]',$('[data-version="'+cut+'"]'));
    selected('.moments button',$('.moments [data-time="'+moment+'"]'));
    modal.classList.toggle('wide',key==='mower');
    if(!modal.open){modal.showModal();sync();}
    modal.scrollTop=0;
    player.pause();
    player.muted=auto;
    player.poster='media/'+(key==='shape'?cut:c.still)+'.jpg';
    $('.screen p').hidden=true;
    player.src='media/'+cut+'.mp4';
    player.load();
    if(moment)player.currentTime=moment;
    player.play().catch(err=>{
      if(err.name==='NotAllowedError'&&modal.open){player.muted=true;player.play().catch(()=>{});}
    });
    replaceLink();
  }
  player.onerror=()=>{if(player.hasAttribute('src'))$('.screen p').hidden=false;};
  function closeFilm(){
    player.pause();
    player.removeAttribute('src');
    player.load();
    current='';
    $('#copyFallback').hidden=true;
    if(modal.open)modal.close();
    replaceLink();
    sync();
  }
  all('[data-case]').forEach(b=>b.onclick=()=>show(b.dataset.case,b.dataset.cut,b.dataset.time));
  all('[data-version]').forEach(b=>b.onclick=()=>show('shape',b.dataset.version));
  $('#next').onclick=()=>{
    const sequence=catalog.order.filter(k=>catalog.cases[k].category===catalog.cases[current].category);
    show(sequence[(sequence.indexOf(current)+1)%sequence.length]);
  };
  $('.close').onclick=closeFilm;
  modal.oncancel=e=>{e.preventDefault();closeFilm();};
  modal.onclick=e=>{if(e.target===modal)closeFilm();};
  $('[data-copy="case"]').onclick=e=>copyPublicLink(e.currentTarget,currentUrl().href);
  $('#discuss').onclick=()=>{
    const ref=current;
    closeFilm();
    contactPreview.open({ref,intent:'sample'});
  };
  all('a[href="#contact"]').forEach(link=>link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    contactPreview.open(link.dataset);
  });
  all('[data-symptom]').forEach(b=>b.onclick=()=>{
    const i=b.dataset.symptom;
    selected('[data-symptom]',b);
    all('.remedy dd').forEach((el,j)=>el.textContent=catalog.symptoms[i][j+1]);
    $('.remedy a').dataset.issue=i;
  });
  if($('#sceneCTA'))$('#sceneCTA').dataset.scene='0';
  all('button[data-scene]').forEach(b=>b.onclick=()=>{
    const s=b.dataset.scene;
    selected('button[data-scene]',b);
    $('#scenario').textContent=catalog.scenes[s][1];
    $('#sceneCTA').firstChild.textContent=catalog.scenes[s][2]+' ';
    $('#sceneCTA').dataset.scene=s;
  });
  all('[data-panel]').forEach(b=>b.onclick=()=>{
    all('[data-panel]').forEach(tab=>{$('#panel-'+tab.dataset.panel).hidden=tab!==b;});
    selected('[data-panel]',b);
  });
  const q=new URLSearchParams(location.search);
  const aliases={popilush:'shape',fit:'shape',duda:'class','home-textiles':'bedding'};
  const key=q.get('case');
  if(key)show(Object.hasOwn(aliases,key)?aliases[key]:key,q.get('cut'),q.get('t'),true);
  if(location.hash&&!modal.open)document.fonts.ready.then(()=>{
    document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
  });
})();
