(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const nav = $('#main-nav'), toggle = $('.nav-toggle');
  toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); });
  $$('a',nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); }));
  const key = 'float-demo-events-v1';
  let events;
  try { const saved = JSON.parse(localStorage.getItem(key)); events = Array.isArray(saved) ? saved : structuredClone(window.SAMPLE_EVENTS); } catch { events = window.SAMPLE_EVENTS.map(e=>({...e})); }
  const list = $('#event-list'), select = $('#occasion'), status = $('#event-status');
  const format = value => { const d = new Date(value); return Number.isNaN(d.valueOf()) ? 'Date to be confirmed' : d.toLocaleString(undefined,{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'}); };
  function render() {
    list.replaceChildren(); select.replaceChildren(new Option('General visit','general'));
    if(!events.length) { const p=document.createElement('p'); p.textContent='No sample events. Add one below or reset the sample list.'; list.append(p); }
    events.forEach(event => {
      const card=document.createElement('article'); card.className='event-card';
      const image=document.createElement('div'); image.className='event-image'; if(event.image) image.style.backgroundImage=`url(${JSON.stringify(event.image)})`;
      const info=document.createElement('div'); info.className='event-info';
      const label=document.createElement('p'); label.className='eyebrow'; label.textContent='SAMPLE EVENT · '+format(event.datetime);
      const title=document.createElement('h3'); title.textContent=event.title;
      const desc=document.createElement('p'); desc.textContent=event.description;
      const remove=document.createElement('button'); remove.type='button'; remove.className='remove-event'; remove.textContent='Remove from this browser'; remove.addEventListener('click',()=>{events=events.filter(e=>e.id!==event.id);save();render();status.textContent='Event removed locally.';});
      info.append(label,title,desc,remove); card.append(image,info); list.append(card); select.add(new Option(event.title,event.id));
    });
  }
  function save(){ try { localStorage.setItem(key,JSON.stringify(events)); return true; } catch { status.textContent='Browser storage is full or unavailable. Changes are only kept until this page closes.'; return false; } }
  const eventForm=$('#event-form');
  function error(form,name,message){ const target=form.querySelector(`[data-error="${name}"]`); if(target) target.textContent=message; const input=form.elements[name]; if(input) input.setAttribute('aria-invalid',message?'true':'false'); }
  eventForm.addEventListener('submit',async e=>{e.preventDefault(); const f=e.currentTarget; ['title','datetime','description','image'].forEach(n=>error(f,n,'')); const title=f.elements.title.value.trim(), datetime=f.elements.datetime.value, description=f.elements.description.value.trim(), file=f.elements.image.files[0]; let valid=true;
    if(!title){error(f,'title','Enter an event title.');valid=false;} if(!datetime || Number.isNaN(new Date(datetime).valueOf())){error(f,'datetime','Enter a valid date and time.');valid=false;} if(!description){error(f,'description','Enter a short description.');valid=false;} if(file && (!file.type.startsWith('image/') || file.size>1048576)){error(f,'image','Choose an image of 1 MB or less.');valid=false;} if(!valid)return;
    let image=''; if(file) image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>resolve('');reader.readAsDataURL(file);});
    events.push({id:'event-'+Date.now(),title,datetime,description,image}); const stored=save(); render(); f.reset(); if(stored)status.textContent='Sample event added in this browser.';
  });
  $('#reset-events').addEventListener('click',()=>{events=window.SAMPLE_EVENTS.map(e=>({...e}));const stored=save();render();if(stored)status.textContent='Sample events restored in this browser.';});
  const reservation=$('#reserve-form'); const date=reservation.elements.date; const today=new Date(); today.setMinutes(today.getMinutes()-today.getTimezoneOffset()); date.min=today.toISOString().slice(0,10);
  reservation.addEventListener('submit',e=>{e.preventDefault(); ['occasion','date','guests'].forEach(n=>error(reservation,n,'')); const chosen=events.find(x=>x.id===select.value), value=date.value, guests=Number(reservation.elements.guests.value); let valid=true;
    if(!value || value<date.min){error(reservation,'date','Choose today or a future date.');valid=false;} if(!Number.isInteger(guests)||guests<1||guests>20){error(reservation,'guests','Enter a whole number from 1 to 20.');valid=false;} if(chosen && value && value!==chosen.datetime.slice(0,10)){error(reservation,'date','Choose the date of the selected sample event: '+chosen.datetime.slice(0,10)+'.');valid=false;} if(!valid){$('#reservation-result').replaceChildren();return;}
    const result=$('#reservation-result'); result.replaceChildren(); const strong=document.createElement('strong'); strong.textContent='No real booking has been made or sent.'; const detail=document.createElement('p'); detail.textContent=`${chosen?chosen.title:'General visit'} · ${value} · ${guests} ${guests===1?'guest':'guests'}`; result.append(strong,detail);
  });
  select.addEventListener('change',()=>{const chosen=events.find(x=>x.id===select.value); if(chosen) date.value=chosen.datetime.slice(0,10);});
  render();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const chapters=$$('.chapter');
  const progress=$('.reading-progress');
  const sceneName=$('#scene-name');
  let ticking=false;
  function motion(){
    ticking=false;
    const scrollRange=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    progress.style.setProperty('--read-progress',`${Math.min(100,scrollY/scrollRange*100)}%`);
    document.body.classList.toggle('scrolled',scrollY>80);
    let activeScene=null;
    chapters.forEach(ch=>{
      const rect=ch.getBoundingClientRect();
      if(rect.top<=innerHeight*.5 && rect.bottom>=innerHeight*.5) activeScene=ch.dataset.scene;
      if(reduce.matches || innerWidth<700)return;
      const range=Math.max(1,rect.height-innerHeight);
      const p=Math.max(0,Math.min(1,-rect.top/range));
      const art=$('.chapter-art',ch);
      art.style.setProperty('--zoom',String(1.045-p*.045));
      art.style.setProperty('--shift',`${(p-.5)*20}px`);
    });
    document.body.classList.toggle('in-story',Boolean(activeScene));
    if(activeScene) sceneName.textContent=activeScene;
  }
  addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(motion);ticking=true;}},{passive:true}); addEventListener('resize',motion); reduce.addEventListener?.('change',motion); motion();
})();
