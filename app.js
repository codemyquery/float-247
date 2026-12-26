(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const nav=$('#nav'), toggle=$('#toggle'), dropdown=$('#chapters');
  function closeNav() {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded','false');
    dropdown.open=false;
  }
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',nav.classList.toggle('open'));
  document.addEventListener('click',e=>{
    if (!e.target.closest('header') || e.target.closest('a, [data-menu]')) closeNav();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') closeNav();
  });

  const scenes=$$('.scene'), stops=$$('.positions>div'), stage=$('.stage');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const soundButton=$('.sound');
  const sound=createSoundscape(soundButton);
  const controls=$('.controls');
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>clamp(n)**2*(3-2*clamp(n));
  let active=-1, frame, ranges=[], height=0, ready=false, timer;
  function measure() {
    height=stage.clientHeight;
    ranges=stops.map(stop=>({top:stop.offsetTop, length:stop.offsetHeight}));
    paint();
  }
  function go(index) {
    stops[(index+stops.length)%stops.length].scrollIntoView();
  }
  $('#back').onclick=()=>go(active-1);
  $('#next').onclick=()=>go(active+1);
  document.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
       e.target.closest('input,textarea,select,dialog,nav') ||
       $('dialog[open]') || stage.getBoundingClientRect().bottom<height*.9)return;
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
      e.preventDefault();
      go(active+(e.key==='ArrowRight' ? 1 : -1));
    }
  });
  function changeScene(index) {
    active=index;
    // Skip downloads for chapters crossed during long navigation jumps.
    ready=false;
    clearTimeout(timer);
    timer=setTimeout(()=>{ready=true;schedule()},310);
    scenes.forEach((scene,i)=>{
      scene.inert=i!==index;
      scene.classList.toggle('active',i===index);
      scene.classList.toggle('reveal',i===index && i!==0);
    });
    $('#current').textContent=String(index+1).padStart(2,'0');
    $('.meter span').style.width=((index+1)/scenes.length*100)+'%';
    const explore=$('#explore');
    explore.href=index===6?'#gallery':'#'+stops[index+1].id;
    explore.firstChild.nodeValue=index===6?'Explore gallery':'Scroll to explore ';
  }
  function scrub(scene,time,alpha) {
    const video=$('video',scene);
    if(reduce.matches || navigator.connection?.saveData || !alpha) {
      video.style.opacity=0;return;
    }
    if(!video.src){
      if(!ready || video.dataset.loading)return;
      const url='assets/'+scene.dataset.film+'.mp4';
      video.dataset.loading='true';
      video.preload='auto';
      video.addEventListener('loadeddata',schedule);
      video.addEventListener('seeked',schedule);
      // Blob URLs also support precise seeking on hosts without HTTP byte ranges.
      if(location.protocol==='file:') video.src=url;
      else fetch(url).then(response=>{
        if(!response.ok)throw new Error('Clip unavailable');
        return response.blob();
      }).then(blob=>{video.src=URL.createObjectURL(blob)})
        .catch(()=>{delete video.dataset.loading});
      return;
    }
    if(video.readyState<1 || !Number.isFinite(video.duration))return;
    const target=time*Math.max(0,video.duration-.06);
    if(video.readyState>=2) {
      video.style.opacity=alpha;
      // Hold the last displayed timestamp through intermediate seek events.
      if (!video.seeking) video.dataset.shotTime=video.currentTime;
    }
    if(!video.seeking && video.seekable.length && video.seekable.end(0)>0 &&
       Math.abs(video.currentTime-target)>.045)video.currentTime=target;
    return Number(video.dataset.shotTime);
  }
  function paint(){
    frame=0;
    const y=Math.max(0,scrollY);
    const end=ranges.at(-1).top+ranges.at(-1).length-height;
    const pastStory=y>end+height*.55;
    $('header').classList.toggle('solid',pastStory);
    // Keep mute within reach when the visitor leaves the story with audio on.
    if(y>end+height*.12 && soundButton.parentNode===controls){
      document.body.append(soundButton);
    }else if(y<=end+height*.12 && soundButton.parentNode!==controls){
      controls.prepend(soundButton);
    }
    let index=0;
    while(index<6 && y>=ranges[index+1].top)index++;
    if(index!==active)changeScene(index);
    const {top,length}=ranges[index];
    const p=clamp((y-top)/(index===6?Math.max(1,length-height):length));
    const blend=index===6||reduce.matches?0:smooth((p-.81)/.19);
    let shotTime;
    for(const [i,scene] of scenes.entries()) {
      const show=i===index||i===index+1 && blend>0;
      scene.style.visibility=show?'visible':'hidden';
      scene.style.opacity=i===index?1:i===index+1?blend:0;
      if(!show)continue;
      const f=i===index&&!reduce.matches?p:0;
      scene.style.setProperty('--lift',(-f*height*.082)+'px');
      scene.style.setProperty('--scale',1+f*.12);
      const isHero=i===0;
      const fade=isHero?1-smooth((f-.06)/.25):1-smooth((f-.72)/.16);
      scene.style.setProperty('--show',i===index ? (i===6?1:fade):0);
      $('.copy',scene).inert=fade<.1 && i!==6;
      const alpha=smooth((f-(isHero ? .14 : .015))/(isHero ? .2 : .16));
      const time=scrub(scene,clamp((f-(isHero ? .18 : .04))/(isHero ? .69 : .79)),alpha);
      if (i===index && blend<.5 && y<=end && !$('#viewer').open) shotTime=time;
    }
    sound.sync(active,shotTime);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',measure);
  reduce.addEventListener('change',measure);

  // Native dialogs keep focus on the active menu or gallery.
  const menu=$('#menu'), viewer=$('#viewer'), media=$('#media');
  $$('dialog').forEach(d=>{
    $('.close',d).onclick=()=>d.close();
    d.addEventListener('click',e=>{
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  });
  const menus=[
    [['Tandoori paneer tikka','Charred peppers, mint chutney, pickled onion'],
     ['Dal makhani','Black lentils, tomato, butter and cream'],
     ['Saffron pulao','Basmati rice, toasted cashews and saffron'],
     ['Gulab jamun','Warm cardamom syrup and pistachio']],
    [['Lakeside fizz','Fresh lime, mint and sparkling water'],
     ['Sunset cooler','Mango, ginger, lemon and crushed ice'],
     ['Rose & tonic','Rose cordial, cucumber and tonic water'],
     ['Cold coffee','Espresso, chilled milk and vanilla']]
  ];
  $$('[data-menu]').forEach(button=>button.onclick=()=>{
    const page=Number(button.dataset.menu);
    $$('.switch button').forEach((b,i)=>b.setAttribute('aria-pressed',i===page));
    $('#menu-art').style.backgroundImage='url(assets/'+(page?'drink4':'food3')+'.webp)';
    $('#menu-art').style.backgroundPosition=page?'70% center':'center';
    $('#dishes').innerHTML=menus[page].map(([name,desc])=>'<article><h3>'+name+'</h3><p>'+desc+'</p></article>').join('');
    if(!menu.open)menu.showModal();
  });
  const gallery=[['lake-approach','The illuminated bridge'],['drink4','Lime and mint fizz'],['dining','The dining room'],['food3','Tandoori paneer'],['moon','Azzuree by moonlight']];
  let photo=0;
  function showPhoto(n) {
    photo=(n+gallery.length)%gallery.length;
    const [src,title]=gallery[photo];
    const img=new Image();
    img.src='assets/'+src+'.webp';img.alt=title;
    media.replaceChildren(img);
    $('.media-tools span').textContent=(photo+1)+' / '+gallery.length+'  ·  '+title;
    if(!viewer.open)viewer.showModal();
  }
  gallery.forEach(([src,title],i)=>{
    const b=document.createElement('button'),img=new Image();
    img.src='assets/'+src+'.webp';img.alt=title;img.loading='lazy';
    b.append(img);b.onclick=()=>showPhoto(i);$('#photos').append(b);
  });
  $$('.media-tools button').forEach((b,i)=>b.onclick=()=>showPhoto(photo+(i?1:-1)));
  viewer.onkeydown=e=>{
    if(viewer.classList.contains('film'))return;
    if(e.key==='ArrowLeft')showPhoto(photo-1);
    if(e.key==='ArrowRight')showPhoto(photo+1);
  };
  let soundWasOn=false;
  $$('[data-watch]').forEach(b=>b.onclick=()=>{
    const film=document.createElement('video');
    film.playsInline=true;film.controls=true;
    film.poster='assets/arrival.webp';
    film.src='assets/evening.mp4';
    film.setAttribute('aria-label','An evening afloat, from the bridge to Triton Club. Instrumental soundtrack.');
    soundWasOn=sound.enabled;
    film.muted=!soundWasOn;
    if(soundWasOn)sound.toggle();
    media.replaceChildren(film);viewer.classList.add('film');viewer.showModal();
    film.play().catch(()=>{});
  });
  viewer.onclose=()=>{
    $('video',viewer)?.pause();
    media.replaceChildren();viewer.classList.remove('film');
    if(soundWasOn&&!sound.enabled)sound.toggle();
    soundWasOn=false;
  };

  // Times entered by visitors and event editors are venue-local.
  const localDateTime=()=>new Date(Date.now()+330*60000).toISOString().slice(0,16);
  const key = 'float-demo-events-v1';
  let events;
  try { const saved = JSON.parse(localStorage.getItem(key)); events = Array.isArray(saved) ? saved : structuredClone(window.SAMPLE_EVENTS); } catch { events = window.SAMPLE_EVENTS.map(e=>({...e})); }
  const list = $('#event-list'), select = $('#occasion'), status = $('#event-status');
  const format = value => { const d = new Date(value); return Number.isNaN(d.valueOf()) ? 'Date to be confirmed' : d.toLocaleString('en-IN',{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'}); };
  function render() {
    list.replaceChildren(); select.length=4;
    const inputs=document.getElementById("reserve-form").elements;
    inputs.date.readOnly=inputs.time.readOnly=false;
    if(!events.some(event=>event.datetime >= localDateTime())) { const p=document.createElement('p'); p.textContent='No sample events. Add one below or reset the sample list.'; list.append(p); }
    events.filter(event=>event.datetime >= localDateTime()).sort((a,b)=>a.datetime.localeCompare(b.datetime)).forEach((event,index) => {
      const card=document.createElement('article'); card.className='event-card';
      const image=document.createElement('div'); image.className='event-image'; const photo = new Image();photo.alt='';photo.loading='lazy'; photo.src=event.image||'assets/'+['rooftop','club','moon'][index%3]+'.webp'; image.append(photo);
      const info=document.createElement('div'); info.className='event-info';
      const label=document.createElement('p'); label.className='eyebrow'; label.textContent='SAMPLE EVENT · '+format(event.datetime);
      const title=document.createElement('h3'); title.textContent=event.title;
      const desc=document.createElement('p'); desc.textContent=event.description;
      const remove=document.createElement('button'); remove.type='button'; remove.className='remove-event'; remove.textContent='Remove from this browser'; remove.addEventListener('click',()=>{events=events.filter(e=>e.id!==event.id);save();render();status.textContent='Event removed locally.';});
      info.append(label,title,desc,remove); const request=document.createElement('a');request.href='#reserve';request.textContent='Enquire ↗';request.className='line';request.dataset.book=event.id;card.append(image,info,request); list.append(card); select.add(new Option(event.title,event.id));
    });
  }
  function save(){ try { localStorage.setItem(key,JSON.stringify(events)); return true; } catch { status.textContent='Browser storage is full or unavailable. Changes are only kept until this page closes.'; return false; } }
  const eventForm=$('#event-form');
  function error(form,name,message){ const target=form.querySelector(`[data-error="${name}"]`); if(target) target.textContent=message; const input=form.elements[name]; if(input) input.setAttribute('aria-invalid',message?'true':'false'); }
  eventForm.addEventListener('submit',async e=>{e.preventDefault(); const f=e.currentTarget; ['title','datetime','description','image'].forEach(n=>error(f,n,'')); const title=f.elements.title.value.trim(), datetime=f.elements.datetime.value, description=f.elements.description.value.trim(), file=f.elements.image.files[0]; let valid=true;
    if(!title){error(f,'title','Enter an event title.');valid=false;} if(!datetime || datetime < localDateTime() || Number.isNaN(new Date(datetime).valueOf())){error(f,'datetime','Enter a future date and time in Gorakhpur.');valid=false;} if(!description){error(f,'description','Enter a short description.');valid=false;} if(file && (!file.type.startsWith('image/') || file.size>1048576)){error(f,'image','Choose an image of 1 MB or less.');valid=false;} if(!valid)return;
    let image=''; if(file) image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>resolve('');reader.readAsDataURL(file);});
    events.push({id:'event-'+Date.now(),title,datetime,description,image}); const stored=save(); render(); f.reset(); if(stored)status.textContent='Sample event added in this browser.';
  });
  $('#reset-events').addEventListener('click',()=>{events=window.SAMPLE_EVENTS.map(e=>({...e}));const stored=save();render();if(stored)status.textContent='Sample events restored in this browser.';});

  render();
  const form=$('#reserve-form'), fields=form.elements, result=$('#reservation-result');
  fields.date.min=localDateTime().slice(0,10);
  eventForm.elements.datetime.min=localDateTime();
  function clearResult(){
    fields.date.setCustomValidity('');
    fields.time.setCustomValidity('');
    result.replaceChildren();
  }
  function selectEvent(){
    clearResult();
    const selected=events.find(e=>e.id===select.value);
    if(selected)[fields.date.value,fields.time.value]=selected.datetime.split('T');
    fields.date.readOnly=fields.time.readOnly=!!selected;
  }
  select.onchange=selectEvent;
  form.oninput=clearResult;
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href="#reserve"]');
    if(!link)return;
    select.value=link.dataset.book||'Dining room';
    selectEvent();
  });
  form.onsubmit=e=>{
    e.preventDefault();
    clearResult();
    const when=fields.date.value+'T'+fields.time.value;
    if(when<=localDateTime()){
      fields.time.setCustomValidity('Choose a future date and time in Gorakhpur.');
      return form.reportValidity();
    }
    const event=events.find(x=>x.id===select.value);
    const enquiry=event?'Is '+event.title+' on the calendar? I would like to enquire about attending.':'I would like to enquire about a reservation for '+select.value+'.';
    const message='Hello Float 24×7, I’m '+fields.guest.value.trim()+'. '+enquiry+'\n'+format(when)+' IST · '+fields.guests.value+' guests\n'+fields.notes.value.trim()+'\nPlease confirm availability.';
    const link=document.createElement('a');
    link.href='https://wa.me/917753888602?text='+encodeURIComponent(message);
    link.rel='noopener noreferrer';link.target='_blank';link.textContent='Open WhatsApp again';
    result.append('Send your message in WhatsApp to request confirmation. ',link);
    link.click();
  };
  document.documentElement.classList.remove('no-js');
  measure();
})();


