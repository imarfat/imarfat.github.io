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
layout()

// Solve the two articulated arm links from the wrist position, viewed from above.
function setupArm(){
  const card=$('.control'), shoulder=$('.shoulder'), elbow=$('.elbow'), wrist=$('.wrist')
  const cube=$('.cube'), impulse=$('.impulse'), correction=$('.correction')
  const initialRoute=card.querySelector('.initial-route')
  const arrow=impulse.querySelector('.force-arrow')
  const base=$('#arm-base'), bx=base.cx.baseVal.value, by=base.cy.baseVal.value
  const upper=74, lower=67, degrees=180/Math.PI
  function pose(x,y){
    const dx=x-bx, dy=y-by, distance=Math.hypot(dx,dy)
    const cosine=(distance**2+upper**2-lower**2)/(2*distance*upper)
    const a=Math.atan2(dy,dx)-Math.acos(Math.max(-1,Math.min(1,cosine)))
    const ex=bx+upper*Math.cos(a), ey=by+upper*Math.sin(a)
    shoulder.setAttribute('transform','translate('+bx+' '+by+') rotate('+a*degrees+')')
    elbow.setAttribute('transform','translate('+ex+' '+ey+') rotate('+Math.atan2(y-ey,x-ex)*degrees+')')
    wrist.setAttribute('transform','translate('+x+' '+y+')')
  }
  function draw(t){
    function ease(start,end){
      const u=Math.max(0,Math.min(1,(t-start)/(end-start)))
      return u*u*(3-2*u)
    }
    const push=ease(4,25), knock=ease(25,30), recover=ease(54,79)
    const x=88+64*push+114*recover, y=96-53*knock+53*recover
    cube.setAttribute('transform','translate('+x+' '+y+')')
    cube.style.opacity=ease(0,3)-ease(84,89)
    // Keep the tail fixed and the tip against the block during the impulse.
    const tip=y+14+18*(1-ease(20,25))+68*ease(32,40)
    const length=Math.max(0,128-tip)
    arrow.setAttribute('transform','translate(152 128) scale('+Math.min(1,length/16)+')')
    arrow.setAttribute('d','M-2 0V'+(12-Math.max(16,length))+'h-6l8-12 8 12h-6V0Z')
    impulse.style.opacity=ease(19,23)-ease(37,43)
    // Anchor dashes at the target so they stay still as the path shortens.
    initialRoute.setAttribute('d','M266 96H'+x)
    initialRoute.style.opacity=ease(0,3)-ease(33,40)
    correction.setAttribute('d','M266 96L'+x+' '+y)
    correction.style.opacity=ease(33,40)-ease(81,87)
    // Retract before changing lanes, then return after the block fades.
    const back=27*(ease(31,39)-ease(48,54))
    pose(x-44-back-178*ease(83,98),96-53*ease(38,48)+53*recover)
  }
  let frame, start, visible=false
  function animate(now){
    if(start===undefined)start=now
    draw(((now-start)/80)%100)
    frame=requestAnimationFrame(animate)
  }
  function refresh(){
    cancelAnimationFrame(frame)
    start=undefined
    if(reduced.matches)draw(54)
    else if(visible && card.classList.contains('active'))frame=requestAnimationFrame(animate)
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    refresh()
  }).observe(card)
  new MutationObserver(refresh).observe(card,{attributeFilter:['class']})
  reduced.addEventListener('change',refresh)
  draw(54)
}
setupArm()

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
