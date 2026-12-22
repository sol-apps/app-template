// Runs before components.js and auth.js so they wire the existing controls.
(() => {
  const body = document.body;
  const current = body.dataset.workspace;
  if (!current) return;
  const paths = {
    apps:'M4 3h5a1 1 0 0 1 1 1v6H3V4a1 1 0 0 1 1-1Zm10 0h6a1 1 0 0 1 1 1v6h-7ZM3 14h7v7H4a1 1 0 0 1-1-1Zm11 0h7v6a1 1 0 0 1-1 1h-6Z',
    build:'M5 12h14M12 5v14',
    review:'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
    releases:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
    observe:'M2 12h5l3.5-9 4 18 3-9H22',
    panel:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 4v16',
    theme:'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
    menu:'M3 6h18M3 12h18M3 18h18',
    close:'M6 6l12 12M6 18 18 6',
    more:'m8 10 4 4 4-4'
  };
  function icon(key) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  }
  function link(key,label,extra='') {
    const url=key==='apps'?'./':key+'.html';
    return '<a class="ws-item ws-'+key+'" href="'+url+'" title="'+label+'" aria-label="'+label+'" '+
      (key===current?'aria-current="page"':'')+'>'+icon(key)+'<span>'+label+'</span>'+extra+'</a>';
  }
  const brand='<a class="brand" href="./" aria-label="Greenlight home"><span class="brand-mark"></span><span>Greenlight</span></a>';
  body.insertAdjacentHTML('afterbegin',
    '<header class="ws-mobile"><button aria-label="Open navigation" aria-haspopup="dialog" aria-controls="ws-drawer">'+icon('menu')+'</button>'+brand+'</header>'+
    '<dialog id="ws-drawer" aria-label="Navigation"></dialog>'+
    '<aside id="workspace">'+
      '<div class="ws-brand">'+brand+
        '<button class="ws-fold" aria-controls="workspace">'+icon('panel')+'</button>'+
        '<button class="ws-close" aria-label="Close navigation">'+icon('close')+'</button></div>'+
      '<nav class="ws-links" aria-label="Workspace">'+link('build','Build a tool')+
        link('apps','Apps')+link('review','Review','<b class="ws-number" hidden></b>')+
        '<div class="ws-ops" hidden>'+link('releases','Releases')+link('observe','Observe')+'</div>'+
      '</nav>'+
      '<div class="ws-bottom">'+
        '<button class="ws-item" data-theme-toggle title="Toggle theme" aria-label="Toggle colour theme">'+icon('theme')+'<span>Appearance</span></button>'+
        '<div class="ws-account"><span data-auth-chip></span></div>'+
      '</div>'+
    '</aside>');
  const rail=document.getElementById('workspace');
  const drawer=document.getElementById('ws-drawer');
  const open=body.querySelector('.ws-mobile button');
  const fold=rail.querySelector('.ws-fold');
  const narrow=matchMedia('(max-width: 760px)');
  const tablet=matchMedia('(max-width: 1140px)');
  let compact=false;
  try { compact=localStorage.getItem('gl-compact')==='yes'; } catch {}
  function layout() {
    if (narrow.matches) {
      if (rail.parentNode!==drawer) drawer.append(rail);
    } else {
      drawer.close();
      if (rail.parentNode===drawer) drawer.after(rail);
    }
    const small=!narrow.matches && (compact || tablet.matches);
    body.classList.toggle('ws-small',small);
    fold.setAttribute('aria-expanded',String(!small));
    fold.title=small?'Expand sidebar':'Collapse sidebar';
    fold.setAttribute('aria-label',fold.title);
  }
  fold.onclick=()=>{
    compact=!compact;
    try { localStorage.setItem('gl-compact',compact?'yes':'no'); } catch {}
    layout();
  };
  open.onclick=()=>drawer.showModal();
  drawer.onclick=e=>{if(e.target===drawer)drawer.close();};
  rail.querySelector('.ws-close').onclick=()=>drawer.close();
  for(const mq of [narrow,tablet])mq.addEventListener('change',layout);
  layout();

  const chip=rail.querySelector('[data-auth-chip]');
  function account() {
    const user=window.GLAuth && GLAuth.user();
    rail.querySelector('.ws-ops').hidden=!(user && user.builder && GLAuth.token());
    const avatar=chip.querySelector('.avatar');
    if(avatar && user && !avatar.querySelector('.ws-name')){
      const initials=document.createElement('span');
      initials.className='ws-initials';
      initials.textContent=avatar.textContent;
      const label=document.createElement('span');
      label.className='ws-name';
      label.textContent=user.name || 'Account';
      avatar.replaceChildren(initials,label);
      avatar.insertAdjacentHTML('beforeend',icon('more'));
      avatar.setAttribute('aria-label','Account menu for '+label.textContent);
    }
    const login=chip.querySelector('a');
    if(login && !login.querySelector('svg')){
      login.setAttribute('aria-label','Sign in');
      login.title='Sign in';
      login.innerHTML='<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span>Sign in</span>';
    }
  }
  new MutationObserver(account).observe(chip,{childList:true});
  window.addEventListener('storage',account);
  function reviewCount() {
    if(!window.GLQ)return;
    const n=GLQ.open(), count=rail.querySelector('.ws-number');
    count.hidden=!n; count.textContent=n;
    count.parentNode.setAttribute('aria-label','Review queue, '+n+' awaiting decision');
  }
  document.addEventListener('DOMContentLoaded',()=>{account();reviewCount();});

  if(current==='review') document.addEventListener('click',reviewCount);
})();
