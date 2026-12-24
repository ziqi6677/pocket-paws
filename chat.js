const panel=$('#panel'), log=$('#log'), setup=$('#setup'), promptBox=$('#message');
let config=null, history=[], pending=null;
function openChat(){
  $('#menu').classList.remove('open');
  panel.hidden=false;
  send('focus');
  showSetup(!config);
}
function showSetup(edit){
  setup.hidden=!edit;
  $('#conversation').hidden=edit;
  $('#edit').hidden=edit;
  (edit?$('#endpoint'):promptBox).focus();
}
function clearDialog(){
  pending?.abort();pending=null;
  history=[];log.replaceChildren();
  $('#submitChat').disabled=false;
}
$('#closeChat').onclick=()=>{panel.hidden=true};
$('#edit').onclick=()=>showSetup(true);
$('#forget').onclick=()=>{
  clearDialog();config=null;
  $('#token').value=$('#model').value=$('#endpoint').value=$('#message').value='';
  $('#error').textContent='已清空本次配置与对话';
};
$('#save').onclick=()=>{
  try{
    const url=new URL($('#endpoint').value.trim());
    const model=$('#model').value.trim();
    if(!model||url.username||url.password||url.search||url.hash||
      !(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error();
    url.pathname=url.pathname.replace(/\/+$/,'');
    if(!url.pathname.endsWith('/chat/completions'))url.pathname=url.pathname.replace(/\/+$/,'')+'/chat/completions';
    config={url:url.href,model,key:$('#token').value.trim()};
    clearDialog();$('#error').textContent='';
    $('#target').textContent=model+' · '+url.host;
    showSetup(false);
  }catch{$('#error').textContent='请填写模型名和 HTTPS 地址，本机可用 HTTP。'}
};
function line(text,role){
  const p=document.createElement('p');p.className=role;p.textContent=text;log.append(p);log.scrollTop=log.scrollHeight;return p;
}
async function ask(){
  const content=promptBox.value.trim();
  if(!config||!content||pending)return;
  const {url,key,model}=config;
  const user={role:'user',content};
  const messages=[{role:'system',content:'你是桌宠'+(kind==='cat'?'小猫糯米':'小狗布丁')+'。温柔简短地陪伴用户，只能聊天，无法查看或操作电脑。'},...history,user];
  promptBox.value='';line(content,'mine');
  const reply=line('正在听…','reply');
  const controller=pending=new AbortController();
  $('#submitChat').disabled=true;
  const timer=setTimeout(()=>controller.abort(),45000);
  try{
    const res=await requestChat(url,key,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
      body:JSON.stringify({model,messages,stream:false}),signal:controller.signal});
    if(!res.ok){reply.textContent='请求失败（'+res.status+'），请检查地址、模型名和密钥。';return}
    const answer=(await res.json()).choices?.[0]?.message?.content;
    if(typeof answer!=='string'||!answer.trim())throw Error();
    if(pending!==controller)return;
    reply.textContent=answer;
    history=[...history,user,{role:'assistant',content:answer}].slice(-10);
  }catch{reply.textContent=controller.signal.aborted?'请求超时，请重试。':'连接失败，请确认服务支持跨域和 Chat Completions。'}
  finally{
    clearTimeout(timer);
    if(pending===controller){pending=null;$('#submitChat').disabled=false;log.scrollTop=log.scrollHeight}
  }
}
$('#submitChat').onclick=ask;
promptBox.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)ask()};
$('#chat').onclick=openChat;
panel.onkeydown=e=>{if(e.key==='Escape')panel.hidden=true};

async function requestChat(url,key,options){
  const bridge=window.webkit?.messageHandlers?.model;
  if(!bridge)return fetch(url,options);
  options.signal.addEventListener('abort',()=>send('stopChat'),{once:true});
  const {status,text}=await bridge.postMessage({url,key,body:options.body});
  return {ok:status>=200&&status<300,status,json:()=>JSON.parse(text)};
}
