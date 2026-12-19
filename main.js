import '@fontsource-variable/dm-sans'
import '@fontsource-variable/noto-sans-devanagari'
import '@fontsource-variable/noto-sans-bengali'
import './style.css'
import {get,set} from 'idb-keyval'
import {createElement,Inbox,ListChecks,FlaskConical,ChevronDown,Upload,Mic,Search,SlidersHorizontal,AudioLines,Check,Play,Pause,SquareCheckBig,Pencil,CalendarDays,ArrowLeft,X,Ellipsis,Trash2,Download,UserRound,Square,FileText,CheckCircle2} from 'lucide'
import {draft,dateIn} from './draft'
import samples from './samples.json'
import {languages} from './languages'
import {interfaces,translator,invitations} from './messages'
import {Languages} from 'lucide'

const $=s=>document.querySelector(s)
const icon=(symbol,size=18)=>createElement(symbol,{width:size,height:size,'stroke-width':1.8,'aria-hidden':true}).outerHTML
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,label,image)=>`<button type="button" class="plain" title="${t(label)}" aria-label="${t(label)}" id="${id}">${icon(image)}</button>`
const initials=name=>esc(name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase())
let locale=await get('interface') || 'en-US'
let t=translator(locale)
let preferredMemo=await get('preferredMemo') || locale
$('.language span').innerHTML=icon(Languages,18)
$('#language').innerHTML=Object.entries(interfaces).map(([code,name])=>`<option value="${code}" lang="${code}">${name}</option>`).join('')
$('#language').value=locale
$('#language').onchange=()=>{
  const inDetail=$('.split')?.classList.contains('show')
  locale=$('#language').value
  t=translator(locale)
  preferredMemo=locale
  set('interface',locale)
  set('preferredMemo',locale)
  render()
  if(inDetail)$('.split')?.classList.add('show')
}
function memoLanguage(value){
  return `<label>${t('Memo language')}<select name="locale">${Object.entries(languages).map(([code,l])=>
    `<option value="${code}" lang="${code}" ${value===code?'selected':''}>${l.name}</option>`).join('')}</select></label>`
}
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
const reviewed=m=>m.reviewed
const main=$('main'), modal=$('dialog')
let memos=await get('memos')
if(!memos){
  memos=samples.map(([title,artist,year,task,owner,text],id)=>({
    id,title,artist,year,task,owner,text,due:dateIn(text),reviewed:id>=6,sample:true,
    duration:[13,8,9,6,9,9,5,6,8,9][id],created:Date.now()-[8,36,80,160,220,420,720,1400,1500,1700][id]*60000
  }))
  await set('memos',memos)
}
let gallery=await get('gallery') || 'Westbridge Gallery'
let teams=await get('teams') || [{},{},{}]
let selected=memos[0],filter=0,query='',reverse=false,activeURL,timer
const save=()=>set('memos',memos).catch(()=>alert(t('Could not save your changes. Check browser storage.')))
function notice(message){
  $('#notice').textContent=t(message)
  clearTimeout(timer)
  timer=setTimeout(()=>$('#notice').textContent='',3000)
}
function show(title,html){
  modal.innerHTML=`<div class="line"><h2 id="modalTitle">${t(title)}</h2>${btn('close','Close',X)}</div>${html}`
  $('#close').onclick=()=>modal.close()
  modal.showModal()
}
$('#profile i').outerHTML=icon(ChevronDown,16)
$('#profile').onclick=()=>{
  show('Workspace settings',`<form><label>${t('Gallery name')}<input required name="gallery" value="${esc(gallery)}"></label>
    <p>Alex Morgan · ${t('This workspace is stored in this browser.')}</p>
    ${memos.some(m=>m.sample)?`<p>${t('The ten example memos use fictional sales and synthesized voices.')}</p><button id="clear" type="button">${t('Remove sample memos')}</button>`:''}
    <button class="primary">${t('Save settings')}</button></form>`)
  if($('#clear')) $('#clear').onclick=()=>{
    if(!confirm(t('Remove all sample memos and their tasks?')))return
    memos=memos.filter(m=>!m.sample)
    selected=memos[0]
    save();modal.close();render()
  }
  modal.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    gallery=e.target.gallery.value.trim()||gallery
    set('gallery',gallery);modal.close();render()
  }
}
const pages=['inbox','queue','pilot']
function render(){
  document.documentElement.lang=locale
  document.title=`Folio — ${t('Gallery workspace')}`
  $('#language').setAttribute('aria-label',t('Language'))
  $('#profile').setAttribute('aria-label',t('Workspace settings'))
  $('article audio')?.pause()
  const page=Math.max(0,pages.indexOf(location.hash.slice(1)))
  if(activeURL)URL.revokeObjectURL(activeURL)
  $('#gallery').textContent=gallery
  const headings=['Memo inbox','Work queue','Pilot tracker'].map(t)
  $('nav').innerHTML=headings.map((name,i)=>`<a href="#${pages[i]}" ${i===page?'aria-current="page"':''}>${icon([Inbox,ListChecks,FlaskConical][i])}${name}${i===1?`<small>${memos.filter(m=>m.reviewed&&!m.done).length}</small>`:''}</a>`).join('')
  const heading=headings[page]
  const subtitle=['Review voice memos and turn them into consignment payout tasks.','Track reviewed payout tasks, owners, and due dates.','Offer three gallery teams a $19 pilot for ten voice memos.'][page]
  main.innerHTML=`<div class="intro line"><div><h1>${heading}</h1><p>${t(subtitle)}</p></div><div class="actions">${
    [ `<button id="upload">${icon(Upload)}${t('Upload audio')}</button><button class="primary" id="record">${icon(Mic)}${t('Record memo')}</button>`,
      `<button id="export" ${memos.some(reviewed)?'':'disabled'}>${icon(Download)}${t('Export CSV')}</button>`,
      `<button id="invite">${icon(FileText)}${t('Pilot invitation')}</button>`][page]}</div></div><section></section>`
  ;[inbox,queue,pilot][page]()
}
function inbox(){
  $('article audio')?.pause()
  $('#upload').onclick=()=>capture(false)
  $('#record').onclick=()=>capture(true)
  $('section').innerHTML=`<div class="split">
    <aside><div class="line list-head"><h2>${t('Voice memos')} <small>${memos.length}</small></h2><div class="actions">${btn('find','Search memos',Search)}${btn('sort','Sort memos',SlidersHorizontal)}</div></div>
    <input type="search" placeholder="${t('Search memos')}…" aria-label="${t('Search memos')}" ${query?'':'hidden'} value="${esc(query)}">
    <div class="tabs">${['All','Needs review','Reviewed'].map((label,i)=>`<button aria-pressed="${i===filter}">${t(label)}${i?` (${memos.filter(m=>!!m.reviewed===(i===2)).length})`:''}</button>`).join('')}</div>
    <div class="rows"></div></aside><article></article></div>`
  const search=$('[type=search]')
  $('#find').onclick=()=>{search.hidden=!search.hidden;search.value=query='';search.focus();list()}
  search.oninput=()=>{query=search.value;list()}
  $('#sort').onclick=()=>{reverse=!reverse;list();notice(reverse?'Oldest first':'Newest first')}
  document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{filter=i;inbox()})
  list()
}
function matches(){
  return memos.filter(m=>(!filter||!!m.reviewed===(filter===2))&&[m.title,m.artist,m.text,m.owner].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
}
function stamp(ms){
  const d=new Date(ms)
  const day=d.toDateString()===new Date().toDateString()?t('Today'):d.toLocaleDateString(locale,{month:'short',day:'numeric'})
  return day+', '+d.toLocaleTimeString(locale,{hour:'numeric',minute:'2-digit'})
}
const art=m=>m.sample?`/${m.id}.webp`:m.art
const thumbnail=m=>art(m)?`<img src="${art(m)}" alt="">`:`<span class="placeholder">${icon(AudioLines,26)}</span>`
function list(){
  const shown=matches()
  if(reverse)shown.reverse()
  if(!shown.includes(selected))selected=shown[0]
  $('.rows').innerHTML=shown.map(m=>`<button class="row" aria-pressed="${m===selected}">${thumbnail(m)}
    <span class="info"><strong>${esc(m.title)}</strong><span>${esc(m.artist||t('Voice memo'))}</span>
    <span class="meta">${icon(AudioLines,14)}${clock(m.duration)}<b>·</b>${stamp(m.created)}</span></span>
    ${m.reviewed?`<span class="checked" title="${t('Reviewed')}">${icon(CheckCircle2,17)}</span>`:`<span class="dot" title="${t('Needs review')}"></span>`}</button>`).join('')||`<p class="empty">${t('No memos here.')}</p>`
  document.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>{
    selected=shown[i];list()
    if(matchMedia('(max-width:800px)').matches){$('.split').classList.add('show');scrollTo(0,0)}
  })
  detail()
}
function detail(){
  $('article audio')?.pause()
  const m=selected
  if(activeURL)URL.revokeObjectURL(activeURL)
  if(!m){$('article').innerHTML=`<p class="empty">${t('Select a memo or record a new one to get started.')}</p>`;return}
  $('article').innerHTML=`<button id="back">${icon(ArrowLeft)}${t('All memos')}</button>
    <div class="art" ${art(m)?`style="background-image:url('${art(m)}')"`:''}>
      <div class="line"><span class="badge ${m.reviewed?'approved':''}">${m.reviewed?icon(Check,14):'<span class="dot"></span>'}${t(m.reviewed?'Reviewed':'Needs review')}</span>${btn('more','Memo options',Ellipsis)}</div>
      <div><h2>${esc(m.title)}</h2>${esc(m.artist)}${m.year?`<span class="year"> · ${m.year}</span>`:''}</div>
    </div>
    <div class="content">
      <div class="player">${btn('play','Play memo',Play)}<span id="elapsed">0:00</span><div class="wave"><canvas></canvas><input aria-label="${t('Audio position')}" type="range" value="0" min="0" max="100" step=".1"></div><span id="total">${clock(m.duration)}</span><button id="speed">1×</button><audio></audio></div>
      <div class="line"><h3>${icon(FileText)}${t('Transcript')}</h3>${btn('edit','Edit transcript',Pencil)}</div>
      <p class="transcript">${m.text?`<span lang="${esc(m.locale||'en-US')}">“${esc(m.text)}”</span>`:t('Add a transcript to draft a task.')}</p>
      <form id="task"><h3>${icon(SquareCheckBig)}${t(m.reviewed?'Reviewed task':'Suggested task')}</h3>
        <label>${t('Task')}<input required name="task" value="${esc(m.task)}" placeholder="${t('Describe the payout action')}"></label>
        <div class="pair"><label>${t('Assignee')}<div class="field"><span class="avatar">${initials(m.owner)||icon(UserRound,15)}</span><input list="owners" name="owner" required value="${esc(m.owner)}" placeholder="${t('Assign to…')}">${icon(ChevronDown,16)}</div></label>
        <datalist id="owners">${[...new Set(['Sophie Chen','Alex Morgan','James Park',...memos.map(m=>m.owner)])].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
        <label>${t('Due date')}<div class="field">${icon(CalendarDays,17)}<input type="date" required name="due" value="${esc(m.due)}">${icon(ChevronDown,16)}</div></label></div>
        <div class="actions foot"><button type="button" id="skip">${t(m.reviewed?'Return to inbox':'Skip for now')}</button><button class="primary">${icon(Check)}${t(m.reviewed?'Save changes':'Approve task')}</button></div>
      </form>
    </div>`
  $('#back').onclick=()=>$('.split').classList.remove('show')
  $('#edit').onclick=()=>edit(m,true)
  $('#more').onclick=()=>edit(m,false)
  const form=$('#task')
  form.oninput=()=>{
    if(!m.reviewed){Object.assign(m,Object.fromEntries(new FormData(form)));save()}
    $('.field .avatar').textContent=initials(form.owner.value)
  }
  $('#skip').onclick=()=>{
    if(m.reviewed){m.reviewed=m.done=false;save();filter=0;render();return}
    const pending=matches().filter(x=>!x.reviewed)
    if(pending.length<2)return notice('No other pending memos in this view')
    const step=reverse?-1:1
    selected=pending[(pending.indexOf(m)+step+pending.length)%pending.length]
    list();$('.row[aria-pressed=true]').scrollIntoView({block:'nearest'})
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(!form.owner.value.trim()||!form.task.value.trim())return alert(t('Enter a task and an assignee.'))
    const approved=m.reviewed
    Object.assign(m,Object.fromEntries(new FormData(form)),{reviewed:true})
    save()
    if(!approved)selected=matches().find(x=>!x.reviewed)||m
    render()
    if(selected&&!selected.reviewed)$('.split').classList.add('show')
    notice(approved?'Task updated':'Task added to work queue')
  }
  player(m)
}

async function player(m){
  const audio=$('article audio'),play=$('#play'),speed=$('#speed'),canvas=$('canvas'),range=$('.wave input')
  const src=m.sample?`/${m.id}.mp3`:(activeURL=URL.createObjectURL(m.blob))
  audio.src=src
  function update(){
    const playing=!audio.paused
    play.innerHTML=icon(playing?Pause:Play,19)
    play.title=t(playing?'Pause memo':'Play memo')
    play.setAttribute('aria-label',play.title)
  }
  play.onclick=()=>audio.paused?audio.play().catch(()=>notice('Unable to play this audio format')):audio.pause()
  audio.onpause=audio.onplay=update
  speed.onclick=()=>{
    audio.playbackRate=audio.playbackRate>=2?1:audio.playbackRate+.25
    speed.textContent=audio.playbackRate+'×'
  }
  let duration=m.duration,peaks=[]
  function draw(){
    const ctx=canvas.getContext('2d')
    canvas.width=Math.max(100,canvas.clientWidth*2)
    canvas.height=88
    const n=Math.floor(canvas.width/8)
    for(let i=0;i<n;i++){
      const h=peaks[Math.floor(i*peaks.length/n)]||5
      ctx.fillStyle=i/n<range.value/100?'#183d33':'#538575'
      ctx.beginPath();ctx.roundRect(i*8,44-h/2,4,h,2);ctx.fill()
    }
  }
  range.oninput=()=>{audio.currentTime=duration*range.value/100;draw()}
  audio.ontimeupdate=()=>{
    if(!audio.isConnected)return
    $('#elapsed').textContent=clock(audio.currentTime)
    range.value=audio.currentTime*100/duration;draw()
  }
  new ResizeObserver(draw).observe(canvas)
  try{
    const bytes=m.sample?await (await fetch(src)).arrayBuffer():await m.blob.arrayBuffer()
    const decoded=await new OfflineAudioContext(1,1,16000).decodeAudioData(bytes)
    if(!canvas.isConnected)return
    duration=decoded.duration
    $('#total').textContent=clock(duration)
    const data=decoded.getChannelData(0)
    const step=Math.ceil(data.length/180)
    for(let i=0;i<data.length;i+=step){
      let sum=0
      for(let j=i;j<Math.min(i+step,data.length);j++)sum+=data[j]**2
      peaks.push(Math.sqrt(sum/step))
    }
    const max=Math.max(...peaks)||1
    peaks=peaks.map(p=>6+72*(p/max)**.72)
    draw()
  }catch{draw()}
}

function edit(m,transcript){
  show(transcript?'Edit transcript':'Memo details',`<form>${transcript?
    `${memoLanguage(m.locale||'en-US')}<textarea aria-label="${t('Transcript')}" rows="6" name="text" required>${esc(m.text)}</textarea>
    <label><input type="checkbox" name="refresh" ${m.task?'':'checked'}> ${t('Replace task fields with a new suggestion')}</label>`:
    `<label>${t('Artwork title')}<input required name="title" value="${esc(m.title)}"></label>
    <label>${t('Artist')}<input name="artist" value="${esc(m.artist)}"></label>
    <button class="danger" id="delete" type="button">${icon(Trash2)}${t('Delete memo')}</button>`}
    <button class="primary">${t('Save changes')}</button></form>`)
  if($('#delete'))$('#delete').onclick=()=>{
    if(!confirm(t('Delete this memo and its task?')))return
    memos=memos.filter(x=>x!==m)
    save();modal.close();render()
  }
  modal.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const {refresh,...fields}=Object.fromEntries(new FormData(e.target))
    Object.assign(m,fields)
    if(refresh)Object.assign(m,draft(m.text,new Date(m.created),m.locale),{reviewed:false,done:false})
    filter=0;query='';save();modal.close();render();$('.split').classList.add('show')
  }
}

function capture(record){
  $('article audio')?.pause()
  show(record?'Record memo':'Upload audio',`<form>
    ${memoLanguage(preferredMemo)}
    ${record?`<button id="start" type="button">${icon(Mic)}${t('Start recording')}</button>`:
    `<input type="file" aria-label="${t('Audio file')}" accept="audio/*" required>`}
    <p id="hint">${t(record?'Allow microphone access. Browser speech recognition may send audio to your browser provider.':'Choose a short audio file, then listen and type or paste its transcript.')}</p>
    <audio controls hidden></audio>
    <label>${t('Artwork title')}<input name="title" required placeholder="${t('Artwork or memo name')}"></label>
    <label>${t('Artist')}<input name="artist" placeholder="${t('Artist name')}"></label>
    <label>${t('Transcript')}<textarea name="text" rows="4"></textarea></label>
    <button class="primary" disabled>${t('Create memo')}</button></form>`)
  const form=modal.querySelector('form'),preview=form.querySelector('audio'),hint=$('#hint'),submit=form.querySelector('.primary'),start=$('#start')
  const choice=form.elements.locale
  choice.onchange=()=>{
    form.text.lang=choice.value
    form.text.placeholder=languages[choice.value].example
  }
  choice.onchange()
  let blob,stream,recorder,speech,url,duration=0,interval
  function stop(){
    clearInterval(interval)
    speech?.stop()
    if(recorder?.state==='recording')recorder.stop()
    stream?.getTracks().forEach(t=>t.stop())
  }
  modal.onclose=()=>{stop();if(url)URL.revokeObjectURL(url);modal.onclose=null}
  function load(file){
    blob=file;submit.disabled=true
    if(url)URL.revokeObjectURL(url)
    if(!file)return
    preview.hidden=false
    preview.onloadedmetadata=()=>{
      if(Number.isFinite(preview.duration))duration=preview.duration
      submit.disabled=false
      hint.textContent=t('Review the transcript or add it manually to suggest an owner and date.')
    }
    preview.onerror=()=>{hint.textContent=t('Unsupported audio. Try an MP3 or WAV file.')}
    preview.src=url=URL.createObjectURL(file)
  }
  if(record)start.onclick=async()=>{
    if(recorder?.state==='recording'){stop();return}
    start.disabled=true
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!form.isConnected||!modal.open){stop();return}
      recorder=new MediaRecorder(stream)
      const chunks=[]
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onstop=()=>{
        if(!form.isConnected||!modal.open)return
        load(new Blob(chunks,{type:recorder.mimeType}))
        choice.disabled=false
        start.textContent=t('Record again')
      }
      recorder.start()
      submit.disabled=true;preview.hidden=true
      const began=Date.now()
      choice.disabled=true
      start.innerHTML=icon(Square)+t('Stop recording')
      start.disabled=true
      hint.textContent=t('Recording')+'…'
      let manual=false
      interval=setInterval(()=>{
        duration=(Date.now()-began)/1000
        start.disabled=duration<1
        hint.textContent=t('Recording')+' · '+clock(duration)+(manual?' · '+t('Enter the transcript manually.'):'')
      },250)
      const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
      form.text.value=''
      if(Speech){
        speech=new Speech()
        speech.continuous=true;speech.lang=choice.value
        speech.onresult=e=>{if(e.target===speech)form.text.value=Array.from(e.results,r=>r[0].transcript).join(' ')}
        speech.onerror=()=>{manual=true}
        try{speech.start()}catch{manual=true}
      }else manual=true
    }catch{
      if(!recorder||recorder.state!=='recording'){stop();hint.textContent=t('Microphone unavailable. Check permissions or upload an audio file.')}
    }finally{if(recorder?.state!=='recording')start.disabled=false}
  }
  else form.querySelector('input').onchange=e=>{
    const file=e.target.files[0]
    if(file)form.elements.title.value=file.name.replace(/\.[^.]+$/,'')
    load(file)
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    if(!blob||submit.disabled)return
    const fields=Object.fromEntries(new FormData(form))
    preferredMemo=fields.locale
    set('preferredMemo',preferredMemo)
    const created=Date.now()
    selected={...fields,...draft(fields.text,new Date(created),fields.locale),id:crypto.randomUUID(),created,blob,duration}
    memos.unshift(selected)
    filter=0;query='';reverse=false
    await save();modal.close();render();$('.split').classList.add('show')
  }
}

function queue(){
  const tasks=memos.filter(reviewed).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.due.localeCompare(b.due))
  $('section').innerHTML=`<div class="panel">${tasks.map((m,i)=>`<div class="queue ${m.done?'done':''}">${thumbnail(m)}
    <div><button class="plain" data-edit="${i}">${esc(m.task)}</button><p>${esc(m.title)}</p></div>
    <span>${esc(m.owner)}</span><span>${new Date(m.due+'T12:00').toLocaleDateString(locale,{month:'short',day:'numeric',year:'numeric'})}</span>
    <button data-done="${i}">${icon(m.done?CheckCircle2:Square,16)}${t(m.done?'Completed':'Mark done')}</button></div>`).join('')||`<p class="empty">${t('Approve a task in the memo inbox to see it here.')}</p>`}</div>`
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
    selected=tasks[b.dataset.edit];filter=0;query=''
    history.pushState(null,'','#inbox');render();$('.split').classList.add('show')
  })
  document.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{
    const task=tasks[b.dataset.done];task.done=!task.done;save();render()
  })
  $('#export').onclick=()=>{
    const rows=[['Artwork title','Artist','Task','Assignee','Due date','Status'].map(t),...tasks.map(m=>[m.title,m.artist,m.task,m.owner,m.due,t(m.done?'Completed':'Open')])]
    const csv=rows.map(row=>row.map(x=>`"${String(x).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')}"`).join(',')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='payout-tasks.csv';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
}

function pilot(){
  $('section').innerHTML=teams.map((team,i)=>`<form class="panel pilot">
    <h2>${t('Gallery')} ${i+1}</h2>
    <div class="pair"><label>${t('Gallery name')}<input name="name" value="${esc(team.name)}"></label>
    <label>${t('Contact')}<input name="contact" value="${esc(team.contact)}"></label>
    <label>${t('Response')}<select name="response">${['Not asked','Awaiting reply','Interested','Declined','Paid','No reply'].map(s=>`<option value="${s}" ${s===team.response?'selected':''}>${t(s)}</option>`).join('')}</select></label>
    <label>${t('Follow-up')}<input type="date" name="follow" value="${esc(team.follow)}"></label></div>
    <label>${t('Objections and notes')}<textarea name="notes" placeholder="${t('Record their exact words')}">${esc(team.notes)}</textarea></label>
    </form>`).join('')+`<p>VA-02597 · ${t('Changes saved in this browser')}</p>`
  document.querySelectorAll('.pilot').forEach((form,i)=>form.oninput=()=>{
    teams[i]=Object.fromEntries(new FormData(form));set('teams',teams)
  })
  $('#invite').onclick=()=>show('Pilot invitation',`<textarea aria-label="${t('Pilot invitation')}" rows="10">${invitations[locale]||`Hi there,

How do you track consignment payouts after a sale closes?

For $19 total, I’ll turn ten voice memos into a reviewed list of tasks with owners and due dates. Your team confirms the details and handles all payments.

Would you try one paid batch? If not, what’s the main reason?`}</textarea>`)
}
window.onhashchange=render
render()
