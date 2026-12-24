// Quadrants are registered at the paws, including the shorter lying poses.
const pet=$('#pet'),stage=$('#stage'),crop=$('#photo div');
const frames={cat:[],dog:[]};
let shown='';
let ready=false,walk=true,care=false,near=false,side=1,until=0,pose=0,last='',talkTimer;
let deadline=Date.now()+6500,step=0,steps=0,direction=-1,idle=0,activeSince=Date.now();
function speak(t){
  $('#bubble').textContent=t;
  stage.classList.add('talk');
  clearTimeout(talkTimer);
  talkTimer=setTimeout(()=>stage.classList.remove('talk'),5500);
}
function paint(id,flip=false){
  if(!ready)return;
  if(shown!==kind){shown=kind;last=''}
  if(last===id+':'+flip)return;
  last=id+':'+flip;
  const [img,x,y,w,h]=frames[kind][id];
  const k=Math.min(454/w,382/h);
  Object.assign(crop.style,{
    left:(240-w*k/2)/2+'px',top:(388-h*k)/2+'px',
    width:w*k/2+'px',height:h*k/2+'px',
    backgroundImage:'url("'+img.src+'")',
    backgroundSize:img.width*k/2+'px '+img.height*k/2+'px',
    backgroundPosition:-x*k/2+'px '+(-y*k/2)+'px',
    transform:flip?'scaleX(-1)':'none'
  });
}
Promise.all(['cat','dog'].flatMap(species=>[0,1,2].map(async n=>{
  const img=new Image();
  img.src=species+n+'.png';
  await img.decode();
  const w=img.width/2,h=img.height/2;
  const base=species==='cat'
    ?[1,1,.85,.88,.97,.97,.97,.97,.99,1,1,1]
    :[.98,.98,.84,.84,.93,.93,.93,.93,.98,1,.99,.99];
  for(let j=0;j<4;j++){
    const i=n*4+j;
    const pad=species==='dog'&&n!==1?.026:0;
    frames[species][i]=[img,(j%2+pad)*w,(Math.floor(j/2)+pad)*h,w*(1-2*pad),h*(base[i]-pad)];
  }
}))).then(()=>{ready=true;paint(0);pet.classList.add('loaded')}).catch(()=>say('图片加载失败，请重新解压完整应用'));
function preference(key,defaultValue){
  const button=$('[data-action='+key+']');
  let value=defaultValue;
  try{const saved=localStorage.getItem(key);if(saved!==null)value=saved==='true'}catch{}
  function update(){
    button.textContent=(value?'✓ ':'○ ')+(key==='walk'?'自由散步':'久坐关怀');
    if(key==='walk')walk=value;
    else {care=value;activeSince=Date.now()}
  }
  button.onclick=()=>{
    value=!value;update();
    try{localStorage.setItem(key,String(value))}catch{}
    send(care?'care:on':'care:off');
  };
  update();
}
preference('walk',true);
preference('care',false);
if(care)send('care:on');
function sense(x,y,seconds){
  side=x<160?-1:1;
  near=x>30&&x<290&&y>48&&y<284;
  if(!care)return;
  if(seconds>=180)activeSince=Date.now();
  if(idle>=180&&seconds<2&&!sleeping&&!tasks.length&&form.hidden){
    say('回来啦，我刚睡了一小觉。');happy();
  }
  idle=seconds;
  if(Date.now()-activeSince>=3000000&&seconds<30&&!tasks.length&&!sleeping&&form.hidden){
    say('一起起来伸个懒腰，喝口水吧。');
    pose=10;deadline=Date.now()+4500;activeSince=Date.now();
  }
}
if(!native)document.addEventListener('pointermove',e=>{
  const r=stage.getBoundingClientRect();sense(e.clientX-r.left,e.clientY-r.top,0)
});
function move(){
  if(native)return send(direction>0?'east':'west');
  const next=stage.offsetLeft+direction*6;
  if(next<160||next>innerWidth-160){steps=0;return}
  stage.style.left=next+'px';
}
function choose(now){
  const hour=new Date().getHours(),late=hour>=23||hour<7;
  const r=Math.random();
  deadline=now+3500+Math.random()*6500;
  if(pose===8){pose=3;deadline=now+(late?90000:18000)}
  else if(pose===3)pose=10;
  else if(late&&r<.65||r<.12){pose=8;deadline=now+1900}
  else if(walk&&r<.44){
    direction*=-1;steps=18+Math.floor(Math.random()*13);step=0;pose=0;
  }else pose=[0,2,11,10,0][Math.floor(Math.random()*5)];
}
function life(){
  const now=Date.now(),menu=!$('#panel').hidden||$('#menu').classList.contains('open');
  stage.classList.toggle('busy',!!tasks.length);
  stage.classList.toggle('controls',menu||!form.hidden);
  if(native)send(menu||drag||!form.hidden?'interactive':'sense');
  if(!ready)return;
  if(shown!==kind){steps=0;pose=0;deadline=now+4000;return paint(0)}
  let fixed=null;
  if(sleeping)fixed=3;
  else if(drag)fixed=1;
  else if(pet.classList.contains('happy'))fixed=1;
  else if(tasks.length)fixed=2;
  else if(near||menu||!form.hidden)fixed=near?11:0;
  else if(care&&idle>=180)fixed=3;
  if(fixed!==null){
    steps=0;pose=0;deadline=now+3500;
    return paint(fixed,fixed===11&&side<0);
  }
  if(!steps&&now>=deadline)choose(now);
  if(steps){
    steps--;paint(4+step++%4,direction<0);move();
  }else paint(pose);
}
setInterval(life,125);
speak('我是'+(kind==='dog'?'布丁':'糯米')+'，靠近我就能看到菜单。');
