'use strict';
const contactPreview = (() => {
  const $ = s => document.querySelector(s);
  const form = $('#lead'), fields = form.elements, card = $('.reference');
  const receipt = $('#receipt'), calendar = $('#calendar'), confirm = $('#confirm');
  const titles = {sample:'Apply for a free sample ad', call:'Book a 20-min call', both:'Request a sample and a call'};
  const initial = new URLSearchParams(location.search);
  const event = ['booth','ces'].includes(initial.get('entry'));
  document.querySelectorAll('.event').forEach(el => el.hidden = !event);
  let generated = '', ref = '', slot = 0;
  function resetRef() {
    ref = '';
    card.hidden = true;
    card.querySelector('img').src = 'media/mower.jpg';
    card.querySelector('b').textContent = '';
  }
  card.querySelector('button').onclick = resetRef;
  function update() {
    form.querySelector('[type="submit"]').textContent = titles[fields.intent.value] + ' ↗';
    const required = fields.intent.value !== 'call';
    fields.product.required = required;
    fields.product.parentNode.firstChild.textContent = required ? 'Product link' : 'Product link (optional)';
    for (const key of ['person','company','email']) fields[key].required = true;
    $('#productError').textContent = '';
    fields.product.removeAttribute('aria-invalid');
  }
  form.onchange = e => {if (e.target.name === 'intent') update();};
  function edit() {
    receipt.hidden = true;
    form.hidden = false;
    update();
  }
  function open({intent,service,ref:key,issue,scene,plan}={}) {
    edit();
    const c = Object.hasOwn(catalog.cases,key) && catalog.cases[key];
    const symptom = catalog.symptoms[issue];
    if (c || symptom || service || plan || scene !== undefined) resetRef();
    if (c) {
      ref = key;
      card.querySelector('img').src = 'media/'+c.still+'.jpg';
      card.querySelector('b').textContent = c.name;
      card.hidden = false;
      service = c.category;
    }
    let note = '';
    if (symptom) {
      service = 'paid';
      intent = 'sample';
      note = symptom[0]+'. '+symptom[2]+' '+symptom[3];
    } else if (scene !== undefined) {
      service = 'paid';
      note = catalog.scenes[scene][0]+'. '+(scene==='0'?'Compare one new opening with my current ad.':'Explore the first buying question for my target market.');
    } else if (plan === 'bra') {
      service = 'paid';
      intent = 'sample';
      note = 'Test two openings about visible straps and slipping while keeping the same demonstration.';
    }
    if (service || note) {
      const prior = fields.notes.value;
      if (!prior || prior === generated) fields.notes.value = note;
      else if (note && !prior.includes(note)) fields.notes.value = note+'\n'+prior.replace(generated,'').trim();
      generated = note;
    }
    if (Object.hasOwn(titles,intent)) fields.intent.value = intent;
    if (Object.hasOwn(catalog.names,service)) fields.service.value = service;
    update();
    if (location.hash !== '#contact') history.pushState(null,'','#contact');
    $('#contact').scrollIntoView({behavior:'instant'});
  }
  function validUrl(value) {
    try {
      if (/\s/.test(value)) return false;
      const u = new URL(/^[a-z]+:/i.test(value)?value:'https://'+value);
      return ['http:','https:'].includes(u.protocol) && !u.username && !u.password && /^[^.].*\.[^.]+$/.test(u.hostname);
    } catch {return false;}
  }
  const errors = {
    person:['Enter your name.',v=>v.length],
    company:['Enter a company or brand.',v=>v.length],
    email:['Enter a valid email.',v=>fields.email.validity.valid && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)],
    product:['Enter a product link.',v=>!v&&!fields.product.required || validUrl(v)],
    ad:['Enter an ad link or leave this field blank.',v=>!v || validUrl(v)]
  };
  function validate() {
    let first;
    for (const [name,[message,test]] of Object.entries(errors)) {
      const field = fields[name];
      const valid = test(field.value.trim());
      $('#'+name+'Error').textContent = valid?'':message;
      field.setAttribute('aria-invalid',String(!valid));
      if (!valid) first ||= field;
    }
    if (first) {first.focus(); first.scrollIntoView({block:'center'});}
    return !first;
  }
  const zone = $('#zone');
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (const z of new Set([local,'America/Los_Angeles','America/New_York','Europe/London','Asia/Shanghai'])) {
    zone.add(new Option((z===local?'Local · ':'')+z.replaceAll('_',' '),z));
  }
  const fmt = t => new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:zone.value}).format(t);
  function slots() {
    const box = $('#slots');
    box.replaceChildren();
    slot = 0;
    confirm.disabled = true;
    const d = new Date();
    d.setUTCHours(16,0,0,0);
    while(box.children.length<4) {
      d.setUTCDate(d.getUTCDate()+1);
      if([0,6].includes(d.getUTCDay())) continue;
      for (const offset of [0,7200000]) {
        const t = d.getTime()+offset;
        const btn = document.createElement('button');
        btn.textContent = fmt(t);
        btn.setAttribute('aria-pressed','false');
        btn.onclick = () => {
          slot=t;
          for(const b of box.children) b.setAttribute('aria-pressed',String(b===btn));
          confirm.disabled=false;
        };
        box.append(btn);
      }
    }
  }
  form.onsubmit = e => {
    e.preventDefault();
    if(!validate())return;
    const mode = fields.intent.value;
    const business = catalog.names[fields.service.value] || 'Help me decide';
    receipt.querySelector('h3').textContent = {sample:'Sample application',call:'20-minute call',both:'Sample and call'}[mode]+' · '+business;
    $('#nextSteps').textContent = mode==='call'?'Try a time below. The team would confirm your call by email.':'Our team would review the product for a free sample and email you about selection and next steps.';
    form.hidden = true;
    receipt.hidden = false;
    $('#booked').textContent = '';
    calendar.hidden = mode==='sample';
    if(!calendar.hidden) slots();
    receipt.focus({preventScroll:true});
    receipt.scrollIntoView({block:'center'});
  };
  zone.onchange = slots;
  confirm.onclick = () => {
    if(!slot)return;
    calendar.hidden=true;
    $('#booked').textContent = 'Preview time · '+fmt(slot)+' – '+new Intl.DateTimeFormat('en-US',{timeZone:zone.value,timeStyle:'short'}).format(slot+1200000)+' · '+zone.value+' · 20 minutes';
  };
  $('#edit').onclick = () => {edit();form.scrollIntoView();};
  if(Object.hasOwn(titles,initial.get('intent')))fields.intent.value=initial.get('intent');
  update();
  return {open};
})();
