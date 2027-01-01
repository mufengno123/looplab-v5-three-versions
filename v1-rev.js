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

  const modal = $('#caseDialog'), player = $('#player'), motion = $('#motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const switches = all('[data-select]'), cards = all('[data-clip]'), films = all('.hero video');
  const deck = $('.deck'), projector = $('.projector'), track = $('.track i');
  const keys = switches.map(b => b.dataset.select);
  let active = keys[switches.findIndex(b => b.getAttribute('aria-pressed') === 'true')];
  let paused = reduce.matches, visible = false, playRequest = 0;
  const currentFilm = () => films.find(film => film.dataset.film === active);
  function motionState() {
    motion.setAttribute('aria-label', motion.title = (paused ? 'Play' : 'Pause')+' preview');
    motion.classList.toggle('paused', paused);
  }
  function sync() {
    const request = ++playRequest;
    const film = currentFilm();
    const play = visible && !paused && !document.hidden && !modal.open;
    motionState();
    films.forEach(f => { if (!play || f !== film) f.pause(); });
    if (!play) return;
    film.muted = true;
    film.play().catch(error => {
      if (request === playRequest && error.name !== 'AbortError') {
        paused = true;
        motionState();
      }
    });
  }
  function project(key) {
    const c = catalog.cases[key], film = films[0], brief = $('.brief');
    const vertical = key !== 'mower';
    projector.classList.toggle('portrait', vertical);
    brief.hidden = !vertical;
    if (vertical) {
      $('.brief small').textContent = catalog.names[c.category]+' / '+c.name;
      $('.brief h2').textContent = key === 'drone' ? 'What does the flight feel like?' : 'What makes a creator feel local?';
      $('.brief p').textContent = key === 'drone'
        ? 'A pilot introduces the drone. Then we see Yellowstone through the pilot’s eyes.'
        : 'One creator, four platforms. Portuguese vlogs follow her from home to the beachfront.';
    }
    $('#full').setAttribute('aria-label', 'Watch full film: '+c.name);
    if (film.dataset.film === key) return;
    film.pause();
    film.dataset.film = key;
    film.poster = 'media/'+c.still+'.jpg';
    film.src = 'media/'+c.video+'.mp4';
    film.load();
  }
  function select(key) {
    active = key;
    const c = catalog.cases[key], i = keys.indexOf(key);
    selected('[data-select]', switches[i]);
    if (projector) project(key);
    cards.forEach((card,j) => {
      card.dataset.slot = deck ? ['front','right','left'][(j-i+3)%3] : i === j ? 'front' : 'still';
    });
    $('#watch small').textContent = c.duration;
    $('#watch').setAttribute('aria-label','Watch film: '+c.name+' ('+c.duration+')');
    const count = '0'+(i+1)+' / 03';
    $('#reelNo').textContent = projector ? count+'   ·   '+catalog.names[c.category] :
      deck ? count+'   ·   '+(key==='bedding' ? '$510K GMV' : c.type) : 'Preview   '+count+'   ·   '+c.duration;
    if ($('#reelName')) $('#reelName').textContent = c.name;
    if (track) track.style.transform='scaleX(0)';
    sync();
  }
  films.forEach(film => {
    film.muted = true;
    film.addEventListener('playing', () => film.classList.add('ready'));
    if (track) film.addEventListener('timeupdate', () => {
      if (active === film.dataset.film && film.duration) track.style.transform = 'scaleX('+film.currentTime/film.duration+')';
    });
  });
  // A stationary pointer must never trigger the new card sliding underneath it.
  let hoverTimer, lastPoint;
  switches.forEach(button => {
    const key = button.dataset.select;
    button.onclick = () => { clearTimeout(hoverTimer); select(key); };
    if (projector) return;
    const card = button.closest('[data-clip]');
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      if (lastPoint && event.clientX === lastPoint[0] && event.clientY === lastPoint[1]) return;
      lastPoint = [event.clientX, event.clientY];
      clearTimeout(hoverTimer);
      if (key !== active) hoverTimer = setTimeout(() => select(key), 125);
    });
    card.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
  });
  all('[data-delta]').forEach(button => button.onclick = () =>
    select(keys[(keys.indexOf(active)+Number(button.dataset.delta)+keys.length)%keys.length]));
  all('#watch, #full, #filmAction').forEach(button => button.onclick = () => show(active));
  motion.onclick = () => { paused = !paused; sync(); };
  select(active);
  new IntersectionObserver(([e]) => {visible=e.isIntersecting;sync();}).observe($('.showcase'));
  reduce.addEventListener('change', e => {paused=e.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',() => { films.forEach(f => f.pause());player.pause(); });

  const tabs = all('[data-panel]');
  function openTab(tab) {
    tabs.forEach(item => {
      const on = tab === item;
      item.setAttribute('aria-selected', String(on));
      item.tabIndex = on ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((tab,index) => {
    tab.onclick = () => openTab(tab);
    tab.onkeydown = event => {
      const target = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:tabs.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      const next = tabs[(target+tabs.length)%tabs.length];
      openTab(next);
      next.focus();
    };
  });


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
    const allowed=key==='mower'?[3,14,20]:key==='bedding'?[1,6,12]:[];
    moment=allowed.includes(Number(start))?Number(start):0;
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
    player.style.maxWidth='';
    player.onloadedmetadata=()=>{player.style.maxWidth=player.videoWidth+'px';};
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
  const q=new URLSearchParams(location.search);
  const aliases={popilush:'shape',fit:'shape',duda:'class','home-textiles':'bedding'};
  const key=q.get('case');
  if(key)show(Object.hasOwn(aliases,key)?aliases[key]:key,q.get('cut'),q.get('t'),true);
  if(location.hash&&!modal.open)document.fonts.ready.then(()=>{
    document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
  });
})();
