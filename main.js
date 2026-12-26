const $ = s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement, theme=$('#theme'), sound=$('#sound')
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-width:720px)')
const click=new Audio('assets/click.wav')
click.preload='auto'
let enabled=true
try{enabled=localStorage.sound!=='off'}catch{}
function controls(){
  sound.setAttribute('aria-pressed',enabled)
  theme.setAttribute('aria-pressed',root.classList.contains('dark'))
}
controls()
function tick(volume=.40){
  if(!enabled)return
  click.currentTime=0
  click.volume=volume
  click.play().catch(()=>{})
}
sound.onclick=()=>{
  enabled=!enabled
  if(!enabled)click.pause()
  controls()
  try{localStorage.sound=enabled?'on':'off'}catch{}
  tick()
}
let themeTransition
theme.onclick=()=>{
  if(themeTransition)return
  const rect=theme.getBoundingClientRect()
  const x=rect.left+rect.width/2, y=rect.top+rect.height/2
  const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))
  tick()
  function change(){
    root.classList.toggle('dark')
    controls()
    try{localStorage.theme=root.classList.contains('dark')?'dark':'light'}catch{}
  }
  if(!document.startViewTransition||reduced.matches)return change()
  const transition=themeTransition=document.startViewTransition(change)
  transition.ready.then(()=>{
    root.animate({
      clipPath:[0,radius].map(r=>'circle('+r+'px at '+x+'px '+y+'px)')
    },{duration:540,easing:'cubic-bezier(.28,.65,.3,1)',pseudoElement:'::view-transition-new(root)'})
  },()=>{}) // The browser can skip the animation when the tab is hidden.
  transition.finished.finally(()=>{themeTransition=null})
}
for(const link of all('.intro nav a')) $('.footer-links').append(link.cloneNode(true))
all('a').forEach(el=>el.addEventListener('click',()=>tick(.22)))
const welcome=$('.welcome')
if(location.hash || reduced.matches || !welcome.animate){
  welcome.remove()
}else{
  const greetings=[
    [0,'en','Hello'],[570,'hr','Pozdrav'],[1000,'de','Guten tag'],
    [1420,'zh','你好'],[1820,'hi','नमस्ते'],[2210,'nl','Hallo']
  ]
  const reveal=2720
  const hand=$('.hand')
  const words=greetings.map(([,lang,text],i)=>{
    const word=i ? $('.greeting').cloneNode(false) : $('.greeting')
    word.lang=lang
    word.textContent=text
    if(i)welcome.append(word)
    return word
  })
  greetings.forEach(([delay],i)=>{
    const end=greetings[i+1]?.[0] ?? reveal
    const duration=end-delay+110
    words[i].animate([
      {opacity:0,transform:'translateY(15px)',easing:'ease-out'},
      {opacity:1,transform:'translateY(0)',offset:155/duration},
      {opacity:1,transform:'translateY(0)',offset:1-135/duration,easing:'ease-in'},
      {opacity:0,transform:'translateY(-18px)'}
    ],{delay,duration,fill:'both'})
  })
  hand.animate({rotate:['-10deg','16deg']},{
    duration:reveal/8,iterations:8,direction:'alternate',easing:'ease-in-out',fill:'both'
  })
  hand.animate({opacity:[1,0],translate:['0 0','0 -18px']},{delay:reveal-25,duration:135,fill:'forwards'})

  // Dissolve the intro in place while the page rises in staggered layers.
  const entrance=[['header',0,60],['.frame',45,112],['.intro>p:first-child',80,84],
    ['h1',120,98],['.role',165,76],['.place',190,76],['nav',235,64],
    ['.down',270,38],['#projects h2',280,45]]
  for(const [selector,delay,distance] of entrance){
    $(selector).animate({translate:['0 '+distance+'px','0 0'],opacity:[0,1]},
      {delay:reveal+delay,duration:740,easing:'cubic-bezier(.18,.8,.24,1)',fill:'backwards'})
  }
  const fade=welcome.animate({opacity:[1,0]},
    {delay:reveal,duration:390,easing:'ease-in-out',fill:'forwards'})
  fade.finished.then(()=>welcome.remove())
}
const skills=$('.skill-grid')
if(!reduced.matches && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      skills.classList.remove('waiting')
      observer.disconnect()
    }
  },{rootMargin:'0px 0px -6%'})
  skills.classList.add('waiting')
  observer.observe(skills)
}
// Piece outlines share a base and use the square's side-specific palette.
const pieces={
  p:'<path d="M14 37Q22 28 20 24A8 8 0 1 1 28 24Q26 28 34 37Z"/>',
  r:'<path d="M11 37L15 31V21L10 16V7H16V12H21V7H27V12H32V7H38V16L33 21V31L37 37Z"/><path class="detail" d="M15 20H33M15 31H33"/>',
  n:'<path d="M12 37C12 28 25 27 23 19L13 26Q8 27 6 21L15 11L16 5L22 9Q38 9 37 37Z"/><path class="detail" d="M25 14Q32 17 31 32M16 16L18 15"/>',
  b:'<path d="M11 37Q23 31 16 24Q9 17 24 6Q39 17 32 24Q25 31 37 37Z"/><path class="detail" d="M18 27H30M29 12L23 19"/><circle cx="24" cy="6" r="3"/>',
  q:'<path d="M10 37L14 29L7 13L18 21L24 9L30 21L41 13L34 29L38 37Z"/><circle cx="7" cy="12" r="3"/><circle cx="41" cy="12" r="3"/><circle cx="24" cy="8" r="3"/><path class="detail" d="M14 29Q24 26 34 29"/>',
  k:'<path d="M24 4V16M19 8H29" stroke-width="3"/><path d="M11 37L14 30C-1 13 14 9 24 18C34 9 49 13 34 30L37 37Z"/><path class="detail" d="M14 30Q24 26 34 30M24 18V25"/>'
}
const ranks=['r bqkb r','pppp ppp','  n  n  ','    p   ','  B P   ','     N  ','PPPP PPP','RNBQK  R']
const board=$('.tiles')
for(const piece of ranks.join('')){
  const square=document.createElement('i'), n=board.children.length
  if((n+Math.floor(n/8))%2)square.className='blue'
  if(piece!==' '){
    const type=piece.toLowerCase(),side=piece===type?'black':'white'
    square.innerHTML='<svg class="'+side+'" viewBox="0 0 48 48">'+pieces[type]+'<path d="M8 42Q8 36 13 36H35Q40 36 40 42Z"/></svg>'
  }
  board.append(square)
}
const cards=all('.card'), articles=all('article'), dots=all('.dots button'), aside=$('aside')
let active=-1
function select(index){
  if(index===active)return
  active=index
  cards.forEach((card,i)=>{
    const depth=(i-index+cards.length)%cards.length, current=mobile.matches||i===index
    card.classList.toggle('active',current)
    card.inert=!current
    card.style.transform=current?'none':'translate3d('+depth*2+'%,'+depth*2+'%,-'+depth*45+'px) rotate('+depth*3+'deg)'
    card.style.zIndex=cards.length-depth
    dots[i].classList.toggle('active',current)
    dots[i].setAttribute('aria-pressed',current)
    articles[i].classList.toggle('active',current)
  })

  if(!mobile.matches&&index!==2)stopDemo()
}
function layout(){
  active=-1
  cards.forEach((card,i)=>{
    if(!articles[i].nextElementSibling?.classList.contains('inline')){
      const slot=document.createElement('aside')
      slot.className='inline'
      slot.innerHTML='<div class="deck"></div>'
      articles[i].after(slot)
    }
    const slot=articles[i].nextElementSibling
    slot.hidden=!mobile.matches
    ;(mobile.matches?slot.firstChild:aside.firstElementChild).append(card)
  })
  aside.hidden=mobile.matches
  scrollFrame()
}
dots.forEach((dot,i)=>dot.onclick=()=>{
  tick()
  articles[i].scrollIntoView({block:'start'})
})
const grid=$('.grid'),tiles=$('.tiles'),scrollPrompt=$('.down')
let pending=false
function scrollFrame(){
  pending=false
  scrollPrompt.classList.toggle('scrolled',mobile.matches && scrollY>0)
  const h=innerHeight
  const target=articles.findLastIndex(a=>a.getBoundingClientRect().top<=h*.48)
  select(Math.max(0,target))
  if(reduced.matches)return
  if(scrollY<=grid.offsetHeight+80){
    grid.style.setProperty('--shift',scrollY*.27+'px')
    grid.style.setProperty('--lift',scrollY*.084+'px')
  }
  // Use the untransformed parent so the board's tilt never feeds back into the scroll math.
  const top=tiles.parentElement.getBoundingClientRect().top
  const remaining=Math.max(0,root.scrollHeight-h-scrollY)
  const travel=Math.max(1,Math.min(h*.68,h-top+remaining))
  const progress=Math.max(0,Math.min(1,(h-top)/travel))
  const tilt=1-progress*progress*(3-2*progress)
  tiles.style.setProperty('--tilt',23*tilt+'deg')
  tiles.style.setProperty('--angle',-12*tilt+'deg')
}
function onScroll(){
  if(!pending)requestAnimationFrame(scrollFrame)
  pending=true
}
addEventListener('scroll',onScroll,{passive:true})
addEventListener('resize',onScroll)
mobile.onchange=layout
for(const el of [$('.frame'),aside]){
  function tilt(x,y){
    el.style.setProperty('--x',x+'deg')
    el.style.setProperty('--y',y+'deg')
  }
  el.onpointermove=e=>{
    if(reduced.matches||e.pointerType!=='mouse')return
    const box=el.getBoundingClientRect()
    tilt((.5-(e.clientY-box.top)/box.height)*12,((e.clientX-box.left)/box.width-.5)*14)
  }
  el.onpointerleave=()=>tilt(0,0)
}
const record=$('#record'), pause=$('#pause'), meter=$('.meter')
let clock, elapsed=0, since=0
function recorderView(view){
  for(const name of ['idle','live','end']) $('.rec-'+name).hidden=name!==view
  $('#source-name').textContent=view==='live'?'Capturing from':'Current tab'
}
function stopDemo(){
  clearInterval(clock)
  elapsed=0
  recorderView('idle')
}
function drawTime(){
  const seconds=Math.floor((elapsed+performance.now()-since)/1000)
  $('.timer').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  meter.style.setProperty('--level',reduced.matches?'60%':(30+Math.random()*65)+'%')
}
function runDemo(){
  since=performance.now()
  pause.textContent='Pause'
  $('#status').textContent='Recording this tab'
  drawTime()
  clock=setInterval(drawTime,150)
}
record.onclick=()=>{
  tick()
  recorderView('live')
  runDemo()
  pause.focus({preventScroll:true})
}
pause.onclick=()=>{
  tick()
  if(pause.textContent==='Resume')return runDemo()
  clearInterval(clock)
  drawTime()
  elapsed+=performance.now()-since
  meter.style.setProperty('--level','0%')
  pause.textContent='Resume'
  $('#status').textContent='Recording paused'
}
$('#stop').onclick=()=>{
  tick()
  if(pause.textContent==='Pause')drawTime()
  $('#duration').textContent=$('.timer').textContent+' · No audio saved'
  stopDemo()
  recorderView('end')
  $('#again').focus({preventScroll:true})
}
$('#again').onclick=()=>{
  tick()
  stopDemo()
  record.focus({preventScroll:true})
}
layout()

// Each grid clips its own copy of the same pointer companion.
const layers=all('.grid,#skills').map(section=>{
  const layer=document.createElement('div')
  layer.className='bot-layer'
  layer.setAttribute('aria-hidden','true')
  layer.innerHTML='<div class="companion"><img src="assets/bot.svg" alt="" draggable="false"></div>'
  section.prepend(layer)
  return [layer,layer.firstElementChild]
})
let x,y,vx,vy,goalX,goalY,frame,lastTime,tracking=false
let pointerX,pointerY
function setDestination(){
  const right=root.clientWidth-38, bottom=innerHeight-48
  goalX=Math.max(38,pointerX+51>right ? pointerX-51 : pointerX+51)
  goalY=Math.max(44,pointerY+55>bottom ? pointerY-55 : pointerY+55)
}
function follow(now){
  // Integrate a damped spring in small steps so momentum survives direction changes.
  let remaining=Math.min(.06,(now-lastTime)/1000||1/60)
  lastTime=now
  while(remaining>0){
    const dt=Math.min(remaining,1/120)
    vx+=((goalX-x)*39-vx*6.1)*dt
    vy+=((goalY-y)*35-vy*5.8)*dt
    x+=vx*dt
    y+=vy*dt
    if(x<33||x>root.clientWidth-33){
      x=Math.max(33,Math.min(root.clientWidth-33,x))
      vx*=-.35
    }
    if(y<39||y>innerHeight-39){
      y=Math.max(39,Math.min(innerHeight-39,y))
      vy*=-.35
    }
    remaining-=dt
  }
  const lean=20*Math.tanh(vx/760)
  const bounds=layers.map(([layer])=>layer.getBoundingClientRect())
  layers.forEach(([,bot],i)=>{
    const box=bounds[i]
    bot.style.transform='translate3d('+(x-box.left-29)+'px,'+(y-box.top-34)+'px,0) rotate('+lean+'deg)'
    bot.style.opacity=tracking?'1':'0'
  })
  const drifting=Math.hypot(goalX-x,goalY-y)>.2||Math.hypot(vx,vy)>1
  frame=tracking && drifting ? requestAnimationFrame(follow):0
}
function scheduleBot(){
  if(!frame)frame=requestAnimationFrame(follow)
}
addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||reduced.matches)return
  pointerX=event.clientX
  pointerY=event.clientY
  setDestination()
  if(!tracking){x=goalX;y=goalY;vx=0;vy=0;tracking=true}
  scheduleBot()
})
function hideBot(){
  tracking=false
  cancelAnimationFrame(frame)
  frame=0
  layers.forEach(([,bot])=>bot.style.opacity='0')
}
document.documentElement.addEventListener('pointerleave',hideBot)
addEventListener('blur',hideBot)
reduced.addEventListener('change',hideBot)
addEventListener('resize',()=>{if(tracking){setDestination();scheduleBot()}})
for(const name of ['scroll','animationend']){
  addEventListener(name,()=>{if(tracking)scheduleBot()},{passive:true})
}

// TabFind preview searches only the examples below.
const samples=[
  ['BenchmarkMe · Visual Memory','benchmarkme.example/tests','Test your visual memory by recalling the tiles that light up. Each round adds another tile.'],
  ['Chessly · Pattern recognition','chessly.com/lessons','Chess puzzles train your memory for patterns. Look for checks, captures and threats before calculating a variation.'],
  ['Robotics lab notes','notes.example/robots','The planner keeps a map of obstacles in memory and updates it when a robot detects a change.'],
  ['European Amateur Championship','chess.example/events','The 2022 European Amateur Chess Championship took place in Zagreb.'],
  ['Tab Recorder · Help','recorder.example/help','Record audio from a browser tab and save it locally as a WebM file.']
]
const query=$('#find-query'), results=$('#find-results'), statusLine=$('#find-status')
let selected=0, matches=[], reading=false
function highlight(text){
  const node=document.createElement('span')
  const phrase=query.value.trim().toLowerCase()
  const at=text.toLowerCase().indexOf(phrase)
  if(!phrase||at<0){node.textContent=text;return node}
  const mark=document.createElement('mark')
  mark.textContent=text.slice(at,at+phrase.length)
  node.append(text.slice(0,at),mark,text.slice(at+phrase.length))
  return node
}
function showPassage(index){
  selected=index
  reading=true
  const [title,url,body]=matches[index]
  statusLine.textContent=url
  const back=document.createElement('button')
  back.className='back'
  back.textContent='← Back to matches'
  back.onclick=()=>{showMatches();results.children[index].focus({preventScroll:true});choose(index)}
  const heading=document.createElement('b')
  heading.append(highlight(title))
  const passage=highlight(body)
  passage.className='passage'
  results.replaceChildren(back,heading,passage)
  results.scrollTop=0
  back.focus({preventScroll:true})
}
function choose(index){
  selected=index
  for(const [i,row] of [...results.children].entries())row.classList.toggle('current',i===index)
  const row=results.children[index]
  if(!row)return
  const top=row.getBoundingClientRect().top-results.getBoundingClientRect().top
  if(top<0)results.scrollTop+=top
  else if(top+row.offsetHeight>results.clientHeight)results.scrollTop+=top+row.offsetHeight-results.clientHeight
}
function showMatches(){
  reading=false
  const term=query.value.trim().toLowerCase()
  const has=text=>text.toLowerCase().includes(term)
  const score=([title,url])=>Number(has(title))*2+Number(has(url))
  matches=samples.filter(tab=>tab.some(has)).sort((a,b)=>score(b)-score(a))
  statusLine.textContent=matches.length ? matches.length+' sample tab'+(matches.length===1?'':'s')+(term?' matched':'') : 'No matches. Try “chess” or “memory”.'
  results.replaceChildren()
  matches.forEach(([title,url,body],index)=>{
    const row=document.createElement('button')
    const heading=document.createElement('b')
    heading.append(highlight(title))
    const text=has(body)?body:url
    const at=text.toLowerCase().indexOf(term)
    const start=at<24?0:text.lastIndexOf(" ",at-12)+1
    row.append(heading,highlight((start?'…':'')+text.slice(start)))
    row.onclick=()=>showPassage(index)
    row.onfocus=()=>choose(index)
    results.append(row)
  })
  choose(0)
}
query.oninput=showMatches
query.onfocus=()=>query.select()
$('.find-popup').addEventListener('keydown',e=>{
  if(e.key==='Escape'&&reading){
    e.preventDefault()
    showMatches()
    query.focus({preventScroll:true})
  }else if(!reading&&matches.length){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      choose((selected+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length)
      if(e.target!==query)results.children[selected].focus({preventScroll:true})
    }else if(e.key==='Enter'&&e.target===query){
      e.preventDefault()
      showPassage(selected)
    }
  }
})
showMatches()

const contact=$('#contact'), copyEmail=$('#copy-email')
for(const link of all('nav a[href^="mailto:"],.footer-links a[href^="mailto:"]')){
  link.setAttribute('aria-haspopup','dialog')
  link.onclick=event=>{
    if(!contact.showModal)return
    event.preventDefault()
    $('#copy-status').textContent=''
    contact.showModal()
  }
}
contact.onclick=event=>{
  if(event.target!==contact)return
  const box=contact.getBoundingClientRect()
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)contact.close()
}
copyEmail.onclick=async()=>{
  const address=$('#address')
  try{
    await navigator.clipboard.writeText(address.textContent)
    $('#copy-status').textContent='Copied!'
  }catch{
    const range=document.createRange()
    range.selectNodeContents(address)
    const selection=getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    $('#copy-status').textContent='Address selected · Copy manually'
  }
}

const techTip=document.createElement('div')
techTip.className='tech-tip'
techTip.setAttribute('aria-hidden','true')
document.body.append(techTip)
function hideTechTip(){techTip.classList.remove('visible')}
function showTechTip(icon){
  techTip.textContent=icon.alt
  const box=icon.getBoundingClientRect()
  const center=box.left+box.width/2
  const half=techTip.offsetWidth/2
  const left=Math.max(half+8,Math.min(center,root.clientWidth-half-8))
  techTip.style.left=left+'px'
  techTip.style.top=(box.top-15)+'px'
  techTip.style.setProperty('--pointer',center-left+'px')
  techTip.classList.add('visible')
}
for(const icon of all('.logos img')){
  icon.removeAttribute('title')
  icon.tabIndex=0
  icon.onpointerenter=e=>{if(e.pointerType==='mouse')showTechTip(icon)}
  icon.onpointerleave=e=>{if(e.pointerType==='mouse')hideTechTip()}
  icon.onfocus=()=>showTechTip(icon)
  icon.onblur=hideTechTip
  icon.onclick=()=>showTechTip(icon)
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.logos img'))hideTechTip()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTechTip()})
addEventListener('scroll',hideTechTip,{passive:true})
addEventListener('resize',hideTechTip)
