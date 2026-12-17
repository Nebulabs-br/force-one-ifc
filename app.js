const project = document.querySelector('dialog');
const demo = document.querySelector('#demo');
const byId = id => document.getElementById(id);
const units = [...demo.querySelectorAll('.units button')];
const steps = [...demo.querySelectorAll('.steps li')];
let chosen = null, pending, clock, selectedDoor, digits='';
const keypad=byId('digits');
function number(value){
  digits=value;
  byId('number').textContent=value || 'Digite a unidade';
  byId('dial').disabled=!Number(value);
}
function pad(open){
  number('');
  keypad.hidden=!open;
  demo.querySelector('.houses').hidden=open;
  if(open)keypad.querySelector('button').focus({preventScroll:true});
  else units[0].focus({preventScroll:true});
}
byId('pad').onclick=()=>pad(true);
byId('to-grid').onclick=()=>pad(false);
for(const key of keypad.querySelectorAll('.keys button:not([id])')){
  key.onclick=()=>number((digits+key.textContent).slice(0,3));
}
byId('erase').onclick=()=>number(digits.slice(0,-1));
byId('dial').onclick=()=>call(byId('dial'));
keypad.onkeydown=e=>{
  if(/^\d$/.test(e.key))number((digits+e.key).slice(0,3));
  if(e.key==='Backspace')number(digits.slice(0,-1));
  if(e.key==='Escape')pad(false);
};
const label=()=>chosen===byId('dial')?'AP '+digits:chosen?.textContent||'';
function call(unit){
  chosen=unit;
  showStep(2,byId('answer'),reduced.matches?label()+' recebeu a chamada. Atenda no celular.':'Chamando '+label()+'…');
  if(!reduced.matches){
    pending=setTimeout(()=>{
      demo.classList.remove('connecting');
      byId('live').textContent=label()+' recebeu a chamada. Atenda no celular.';
      if((demo.contains(document.activeElement)||document.activeElement===document.body) && !project.open){
        const rect=demo.querySelector('.devices').getBoundingClientRect();
        if(rect.top<innerHeight&&rect.bottom>0)byId('answer').focus({preventScroll:true});
      }
    },720);
  }
}
function showStep(step, target, message) {
  clearTimeout(pending);
  demo.classList.toggle('connecting',step===2&&!reduced.matches);
  keypad.hidden=true;
  if(step<3||step===5)clearInterval(clock);
  if(step<3){
    camera(null);
    demo.querySelectorAll('.callbar [aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  demo.dataset.step = step;
  for (const block of demo.querySelectorAll('[data-show]')) {
    block.hidden = !block.dataset.show.includes(String(step));
  }
  steps.forEach((item, i) => {
    if (i === Math.min(step,3)) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
  });
  demo.querySelectorAll('.house-name').forEach(item => item.textContent = label());
  byId('door-status').textContent = step === 5 ? 'Entrada liberada' : step > 2 ? 'Em chamada' : 'Chamando…';
  byId('live').textContent = message;
  if(demo.classList.contains('connecting'))return;
  target.focus({preventScroll:true});
  const rect = target.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > innerHeight)
    target.scrollIntoView({block:'nearest',behavior:'instant'});
}
function restart() {
  chosen = null;
  showStep(0,byId('start'),'Toque no IFC para começar.');
}
function chooseAgain(message) {
  const previous = units.includes(chosen)?chosen:units[0];
  chosen = null;
  showStep(1,previous,message);
}
byId('start').onclick = () => chooseAgain('Escolha a casa para iniciar a chamada.');
for(const unit of units)unit.onclick=()=>call(unit);
byId('decline').onclick=()=>chooseAgain('Chamada recusada. Escolha outra casa.');
byId('answer').onclick=()=>{
  const begin=Date.now();
  const tick=()=>byId('elapsed').textContent=new Date(Date.now()-begin).toISOString().slice(14,19);
  tick();clock=setInterval(tick,1000);
  showStep(3,byId('release'),'Videochamada simulada. Deslize ou toque no acesso que deseja liberar.');
};
function camera(btn){
  const feed=demo.querySelector('.feed');
  const active=btn?.getAttribute('aria-pressed')==='false'?btn:null;
  demo.querySelectorAll('[data-cam]').forEach(el=>el.setAttribute('aria-pressed',String(el===active)));
  feed.dataset.view=active?.dataset.cam||'visitante';
  feed.querySelector('span').textContent=active?active.textContent+' · Simulação':'Chamada simulada';
  feed.querySelector('img').alt=active?'Vista simulada da câmera '+active.textContent:'A visitante na entrada.';
}
byId('visitor').onclick=()=>{camera(null);demo.querySelector('[data-cam]').focus({preventScroll:true});};
for(const btn of demo.querySelectorAll('[data-cam]'))btn.onclick=()=>camera(btn);
for(const btn of demo.querySelectorAll('.callbar [aria-pressed]'))btn.onclick=()=>btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-pressed')!=='true'));
for(const btn of demo.querySelectorAll('.slide')){
  let start=null,offset=0,suppress=false;
  function request(){
    selectedDoor=btn;
    byId('question').textContent=btn.id==='release'?'Abrir o portão social?':'Abrir a porta interna?';
    showStep(4,byId('cancel'),byId('question').textContent+' Confirme ou cancele.');
  }
  btn.onclick=e=>{if(!suppress||!e.detail)request();};
  btn.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    start=e.clientX;offset=0;suppress=false;btn.setPointerCapture(e.pointerId);
  };
  btn.onpointermove=e=>{
    if(start===null)return;
    offset=Math.max(0,Math.min(btn.clientWidth-44,e.clientX-start));
    if(Math.abs(e.clientX-start)>5)suppress=true;
    btn.style.setProperty('--shift',offset+'px');
  };
  btn.onlostpointercapture=btn.onpointercancel=()=>{start=null;btn.style.removeProperty('--shift');};
  btn.onpointerup=()=>{
    if(start!==null && offset>=(btn.clientWidth-44)*.82){suppress=true;request();}
    start=null;btn.style.removeProperty('--shift');
  };
}
function cancelRelease() {
  showStep(3,selectedDoor,'Abertura cancelada. A chamada continua.');
}
byId('cancel').onclick = cancelRelease;
demo.addEventListener('keydown', event => {
  if (event.key === 'Escape' && demo.dataset.step === '4') cancelRelease();
});
byId('confirm').onclick = () => {
  byId('done').innerHTML='Entrada liberada <small>(simulação)</small><small>'+selectedDoor.previousElementSibling.textContent+'</small>';
  showStep(5,byId('done'),'Entrada liberada na simulação. Nenhuma porta real foi acionada.');
};
// Alguns navegadores suprimem o clique sintético depois do arraste.
for(const button of [byId('cancel'),byId('confirm')]){
  let tap, fallbackTap;
  button.addEventListener('click',()=>clearTimeout(fallbackTap),true);
  button.onpointerdown=e=>{
    tap=e.pointerType==='touch' && e.isPrimary ? e : null;
  };
  button.onpointercancel=()=>tap=null;
  button.onpointerup=e=>{
    const down=tap;
    tap=null;
    if(down?.pointerId===e.pointerId && Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<9
      && button.contains(document.elementFromPoint(e.clientX,e.clientY))){
      fallbackTap=setTimeout(()=>{
        if(demo.dataset.step==='4' && !project.open)button.click();
      },60);
    }
  };
}
byId('end').onclick = () => chooseAgain('Chamada encerrada. A entrada permaneceu fechada.');
byId('change').onclick = () => chooseAgain('Escolha outra casa.');
for (const id of ['reset','back','again']) byId(id).onclick = restart;

document.querySelectorAll('.request').forEach(button => {
  button.setAttribute('aria-haspopup', 'dialog');
  button.onclick = () => project.showModal();
});
document.querySelector('#close').onclick = () => project.close();

// Vídeo ambiente. O pôster é a única fonte até o início da reprodução.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const connection = navigator.connection;
const motion = document.querySelector('#motion');
const motionButton = document.querySelector('#motion-control');
let inView = false;
let intent = null;
let attempt = 0;
const preferStill = () => reduced.matches || connection?.saveData === true;
function motionLabel(playing) {
  motionButton.classList.toggle('playing', playing);
  motionButton.setAttribute('aria-label', playing ? 'Pausar vídeo' : 'Reproduzir vídeo');
}
function posterOnly() {
  ++attempt;

  motion.pause();
  if (motion.hasAttribute('src')) {
    motion.removeAttribute('src');
    motion.load();
  }
  motionLabel(false);
}
async function syncMotion() {
  if (intent === null && preferStill()) return posterOnly();
  if (!inView || document.hidden || intent === false || project.open || byId('about').open) {
    ++attempt;
    motion.pause();
    return;
  }
  if (!motion.paused) return;
  const current = ++attempt;
  motion.muted = true;
  motion.defaultPlaybackRate = .9;
  if (!motion.hasAttribute('src')) {
    motion.src = 'assets/hero/' + (portrait.matches ? 'v02-540' : 'ambiente-1440') + '.mp4';
  }
  motion.playbackRate = .9;
  try {
    await motion.play();
  } catch {
    if (current === attempt) {
      if (motion.error) motionButton.hidden = true;
      intent = false;
      posterOnly();
    }
  }
}
const portrait = matchMedia('(max-width: 800px)');
function setFormat() {
  posterOnly();
  motion.poster = 'assets/hero/' + (portrait.matches ? 'v02' : 'ambiente') + '-poster.webp';
  syncMotion();
}
portrait.addEventListener('change',setFormat);
setFormat();
motion.onplaying = () => motionLabel(true);
motion.onpause = () => motionLabel(false);
motion.onerror = () => {
  if (!motion.hasAttribute('src')) return;
  intent = false;
  motionButton.hidden = true;
  posterOnly();
};
motionButton.hidden = false;
motionButton.onclick = () => {
  intent = motion.paused;
  syncMotion();
};
function preferenceChanged() {
  if (preferStill()) { intent = null; posterOnly(); }
  else syncMotion();
}
reduced.addEventListener('change', preferenceChanged);
connection?.addEventListener('change', preferenceChanged);
document.addEventListener('visibilitychange', syncMotion);
new MutationObserver(syncMotion).observe(project, {attributes:true,attributeFilter:['open']});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  syncMotion();
}).observe(motion);

// Nenhum botão do rodapé inicia uma conexão.
const about=byId('about');
const notes={
  privacy:['Privacidade nesta prévia','A chamada usa imagens fictícias e um vídeo gravado. A página não acessa sua câmera nem seu microfone. As escolhas da simulação ficam apenas na página e são descartadas ao recarregá-la. A hospedagem no GitHub Pages pode registrar dados de acesso, como o endereço IP.'],
  social:['Force One no Instagram','@forceone.security.technology · A navegação externa está desativada nesta prévia.'],
  credits:['Nebulabs','Design e desenvolvimento da página do IFC para a Force One.']
};
for(const btn of document.querySelectorAll('[data-about]'))btn.onclick=()=>{
  const [heading,body]=notes[btn.dataset.about];
  byId('about-heading').textContent=heading;
  byId('about-text').textContent=body;
  about.showModal();
};
byId('dismiss').onclick=()=>about.close();
new MutationObserver(syncMotion).observe(about,{attributes:true,attributeFilter:['open']});

// Reprodução independente da hero. O retrato continua visível até o primeiro quadro.
const guest=byId('guest-video'), feed=guest.parentElement, guestPlay=byId('guest-play');
let visibleGuest=false,guestIntent=null,guestAttempt=0,guestError=false;
function guestLabel(playing){
  guestPlay.setAttribute('aria-label',(playing?'Pausar':'Reproduzir')+' vídeo da visitante');
  guestPlay.querySelector('path').setAttribute('d',playing?'M8 5v14M16 5v14':'M7 4l12 8-12 8z');
}
async function syncGuest(){
  const token=++guestAttempt;
  const active=['3','4'].includes(demo.dataset.step);
  const visitor=active&&feed.dataset.view==='visitante';
  guestPlay.hidden=!visitor||guestError;
  if(!active||guestError||(guestIntent===null&&preferStill())){
    guest.pause();
    guest.classList.remove('ready');
    if(!active){guestIntent=null;if(guest.readyState)guest.currentTime=0;}
    guestLabel(false);
    return;
  }
  if(!visitor||!visibleGuest||guestIntent===false||document.hidden||project.open||about.open){
    guest.pause();guestLabel(false);return;
  }
  if(!guest.hasAttribute('src'))guest.src='assets/visita.mp4';
  guest.muted=true;
  try{
    await guest.play();
    if(token===guestAttempt){guest.classList.add('ready');guestLabel(true);}
  }catch{
    if(token===guestAttempt){guest.classList.remove('ready');guestLabel(false);}
  }
}
guest.onerror=()=>{guestError=true;syncGuest();};
guestPlay.onclick=()=>{guestIntent=guest.paused;syncGuest();};
const callObserver=new MutationObserver(syncGuest);
for(const [el,attr] of [[demo,'data-step'],[feed,'data-view'],[project,'open'],[about,'open']])
  callObserver.observe(el,{attributes:true,attributeFilter:[attr]});
new IntersectionObserver(([entry])=>{visibleGuest=entry.isIntersecting;syncGuest();}).observe(feed);
document.addEventListener('visibilitychange',syncGuest);
function guestPreference(){guestIntent=null;syncGuest();}
reduced.addEventListener('change',guestPreference);
connection?.addEventListener('change',guestPreference);


// A troca de cena é manual. A chamada compartilhada é apenas ilustrativa.
{
  const choices = [...document.querySelectorAll('.scenarios button')];
  const images = document.querySelectorAll('.scenes i');
  const captions = document.querySelectorAll('.scenes p');
  const scenes = document.querySelector('.scenes');
  const hint = scenes.querySelector('.swipe-hint');
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    hint.classList.add('visible');
    observer.disconnect();
  }).observe(hint);
  const track = scenes.firstElementChild;
  let current = 0, drag = null, slide = null;
  function selectScene(index) {
    current = index;
    choices.forEach((choice, i) => {
      choice.setAttribute('aria-pressed', String(index === i));
      images[i].classList.toggle('current', index === i);
      captions[i].hidden = index !== i;
    });
  }
  function clearSlide() {
    slide?.cancel();
    slide = null;
    track.style.transform = '';
    images.forEach(img => {
      img.style.opacity = '';
      img.style.translate = '';
    });
    // Reposiciona as vizinhas já invisíveis antes de restaurar a transição dos botões.
    if (scenes.classList.contains('dragging')) {
      void track.offsetWidth;
      scenes.classList.remove('dragging');
    }
  }
  choices.forEach((button, index) => {
    button.addEventListener('click', () => {
      drag = null;
      clearSlide();
      selectScene(index);
    });
  });
  const wrap = i => (i + images.length) % images.length;
  scenes.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    clearSlide();
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, dx:0, width:scenes.clientWidth};
    scenes.setPointerCapture(e.pointerId);
  });
  scenes.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) { drag = null; return; }
      drag.horizontal = true;
      scenes.classList.add('dragging');
      for (const dir of [-1,1]) {
        const adjacent = images[wrap(current + dir)];
        adjacent.style.translate = (dir * 100) + '%';
        adjacent.style.opacity = '1';
      }
    }
    drag.dx = Math.max(-drag.width, Math.min(drag.width, dx));
    track.style.transform = 'translateX(' + drag.dx + 'px)';
  });
  function finishSwipe(e) {
    if (drag?.id !== e.pointerId) return;
    const {dx,width,horizontal} = drag;
    drag = null;
    if (!horizontal) return;
    const step = e.type === 'pointerup' && Math.abs(dx) >= Math.min(60,width*.14)
      ? -Math.sign(dx) : 0;
    if (step) {
      hint.hidden = true;
      images[current].style.opacity = '1';
      selectScene(wrap(current + step));
    }
    if (reduced.matches) return clearSlide();
    slide = track.animate([{transform:track.style.transform},
      {transform:'translateX(' + (-step * 100) + '%)'}],
      {duration:260,easing:'cubic-bezier(.2,.7,.25,1)',fill:'forwards'});
    const active = slide;
    slide.onfinish = () => { if (slide === active) clearSlide(); };
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    scenes.addEventListener(event, finishSwipe);
  }
  const family = document.querySelector('.family');
  family.querySelectorAll('.handset').forEach(device => {
    device.append(family.querySelector('template').content.cloneNode(true));
  });
  let inView = false;
  function syncFamily() {
    family.classList.toggle('play', inView && !document.hidden && !reduced.matches);
  }
  reduced.addEventListener('change', syncFamily);
  document.addEventListener('visibilitychange', syncFamily);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncFamily();
  }).observe(family);
}

// Espera o título entrar na área de leitura, sem contar o espaço acima dele.
// Não esconde conteúdo já visível, nem repete a entrada ao voltar.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const inset = Math.min(106, Math.round(innerHeight * .12));
  const groupFor = el => el.matches('h2') ? el.parentElement : el;
  const waiting = new Map();
  function reveal(target, top) {
    clearTimeout(waiting.get(target));
    waiting.delete(target);
    entrances.unobserve(target);
    edge.unobserve(target);
    const group = groupFor(target);
    if (!group.classList.contains('approaching')) return;
    group.classList.remove('approaching');
    if (top > innerHeight * .35 && !reduced.matches) group.classList.add('arrived');
  }
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target, entry.boundingClientRect.top);
    }
  }, {rootMargin:'0px 0px -' + inset + 'px 0px'});
  // Se a rolagem parar na borda, não deixa texto esmaecido esperando outro gesto.
  const edge = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      clearTimeout(waiting.get(target));
      waiting.delete(target);
      if (isIntersecting && groupFor(target).classList.contains('approaching')) {
        waiting.set(target, setTimeout(() => reveal(target, target.getBoundingClientRect().top), 340));
      }
    }
  });
  const targets = [...document.querySelectorAll([
    '.demo-head h2', '.benefits > div', '.routine-intro h2', '.residents h2',
    '.showcase .intro h2', '.split h2', '.guide > li', '.gate', '.invitation h2'
  ].join(','))].filter(el => el.getBoundingClientRect().top >= innerHeight);
  for (const target of targets) {
    groupFor(target).classList.add('approaching');
    entrances.observe(target);
    edge.observe(target);
  }
  reduced.addEventListener('change', () => {
    entrances.disconnect();
    edge.disconnect();
    waiting.forEach(id => clearTimeout(id));
    waiting.clear();
    document.querySelectorAll('.arrived,.approaching').forEach(el => el.classList.remove('arrived','approaching'));
  }, {once:true});
}
