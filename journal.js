const journalSeeds=[{"id": "blue", "time": "2026/12/17 20:16", "title": "天道", "html": "<img src=\"images/tiandao-tea.jpg\" alt=\"《天道》丁元英品茶剧照\"><p><strong>1．看社会，有层次感</strong></p><blockquote><p>“透视社会依次有三个层面：技术、制度和文化。”</p></blockquote><p>这句适合配读书、工作思考类内容。值得琢磨的是：一个问题，除了方法和规则，还可能与人们习惯怎样思考、选择有关。<a href=\"https://www.guaze.com/taici/4795.html\">台词整理</a></p><p><strong>2．简短，适合做图片主文案</strong></p><blockquote><p>“神即道，道法自然，如来。”</p></blockquote><p>这句最有《天道》的哲思气质。结合剧中语境，可以理解为尊重事物自身的规律，减少一厢情愿。<a href=\"https://www.bilibili.com/read/cv14742431/\">相关对白整理</a></p><p><strong>3．关于做事，意思最直接</strong></p><blockquote><p>“强势文化就是遵循事物规律的文化。”</p></blockquote><p>这句的重点在“遵循规律”：判断和行动要有现实依据，光靠愿望不够。这里的“强势”是剧中特定的概念。<a href=\"https://wapbaike.baidu.com/tashuo/browse/content?id=f24f0a802c9572347f0c08a6\">对白及上下文</a></p><p><strong>如果你是想像刚才《华尔街之狼》那样，挑一句配经典剧照，我首推第二句</strong>：短、有辨识度，配丁元英沉思或品茶的画面很合适。</p>", "publishedRevision": 1}, {"id": "mist", "time": "2026/12/17 06:10", "title": "华尔街之狼", "html": "<img src=\"images/wolf-of-wall-street.jpg\" alt=\"华尔街之狼：乔丹在游艇上举杯\"><ol><li><p><strong>开场：富人的自我介绍</strong><br>乔丹用收入、豪宅、游艇和奢侈生活介绍自己。那种把炫耀当成日常的口气，迅速建立了这个人物的荒诞感。</p></li><li><p><strong>初入华尔街：前辈的午餐“教学”</strong><br>马修·麦康纳饰演的汉纳告诉他，这份工作围绕佣金和持续交易运转，客户最终是否赚钱并不是经纪人最关心的事。这段对白把行业讽刺直接摆上桌面。</p></li><li><p><strong>推销低价股：电话里的承诺</strong><br>乔丹把风险极高的股票包装成难得的投资机会。经典之处在于话术、语气与现实之间的反差：客户听见的是希望，经纪人看见的是佣金。</p></li><li><p><strong>向员工演讲：把经济窘迫变成销售动力</strong><br>他拿账单、房租和生活压力刺激员工，鼓动他们拿起电话。这些演讲很有感染力，也暴露了他如何利用别人的焦虑。</p></li><li><p><strong>谈论财富：金钱成为衡量一切的尺度</strong><br>乔丹反复把财富与自由、地位、解决问题的能力绑定。结合全片来看，这些话既是他的信仰，也是他不断越界的借口。</p></li><li><p><strong>宣布留下：“我他妈的不走了！”</strong><br>原本像是一场告别，最后却变成集体狂欢。这句最经典的地方，是他把个人的决定演成了所有人的胜利。</p></li><li><p><strong>游艇上与探员交锋：试探与傲慢</strong><br>乔丹试图用财富和生活方式压过对方，探员则没有接受他的价值尺度。这场戏的对白张力，来自两个人都知道对方在试探什么。</p></li><li><p><strong>结尾：“把这支笔卖给我。”</strong><br>电影最后重新抛出销售问题，并把镜头转向听众。它留下的意味不只关乎销售技巧，也关乎人们为什么依然愿意向这样的人学习成功。</p></li></ol>", "publishedRevision": 2}, {"id": "gold", "time": "2026/12/17 17:42", "title": "一湖橘子汽水", "html": "<p>夕阳落到山脊上，风忽然跑过湖面。细碎的光一颗颗冒上来，像小时候拧开玻璃瓶盖，汽水扑到手背上的那一瞬。</p><p>我在长椅上多坐了一会儿，等最后一点橘色沉到瓶底。</p><img src=\"gold.svg\" alt=\"一湖橘子汽水\">"}];
(async()=>{
 const editId=new URLSearchParams(location.search).get('edit');
 const draftKey='milkbeeno.journal.draft.v1'+(editId?'.'+editId:'');
 const $=s=>document.querySelector(s), mode=document.body.dataset.journal;
 let statusTimer;
 const status=(message,duration=0)=>{
  clearTimeout(statusTimer);
  const el=$('#journal-status');if(!el)return;
  el.textContent=message;
  if(duration)statusTimer=setTimeout(()=>{el.textContent=''},duration);
 };
 let publishedRecords=journalSeeds;
 try{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch('data/articles.json',{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error();
   const records=await response.json();
   if(!Array.isArray(records)||!records.every(item=>typeof item.id==='string'&&typeof item.title==='string'&&typeof item.html==='string'&&typeof item.time==='string'))throw Error();
   publishedRecords=records;
  }finally{clearTimeout(timer)}
 }catch{status('暂时无法获取最新文章，请稍后刷新。')}
 function timelineTime(value){
  const match=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})\s+(\d{1,2}):(\d{2})/.exec(value);
  if(!match)return {date:'',clock:value};
  return {date:match[1]+'/'+match[2].padStart(2,'0')+'/'+match[3].padStart(2,'0'),clock:match[4].padStart(2,'0')+':'+match[5]};
 }
 function read(){return publishedRecords}
 function prepareSubmission(data){
  const payload='<!-- milkbeeno-submission:v1 -->\n```json\n'+JSON.stringify(data,null,2)+'\n```';
  if(payload.length>65000){status('文章过长，请缩短内容后再提交。');return false}
  const url=new URL('https://github.com/MilkBeeno/milkbeeno.github.io/issues/new');
  url.searchParams.set('title','[日常'+(data.action==='delete'?'删除申请':data.action==='update'?'修改投稿':'投稿')+'] '+(data.title||data.id));
  url.searchParams.set('body',payload);
  document.querySelector('.submission-panel')?.remove();
  const panel=document.createElement('section');panel.className='submission-panel';panel.setAttribute('aria-label','提交审核');
  const heading=document.createElement('h2');heading.textContent='稿件已准备好，尚未提交';
  const note=document.createElement('p');note.textContent='请登录 GitHub 并确认提交 Issue。经站主审核通过后才在网站展示；待审核内容在公开 GitHub 仓库中可见。草稿会继续保留。';
  panel.append(heading,note);
  if(url.href.length<=7500){const go=link('前往 GitHub 提交审核',url.href);go.target='_blank';go.rel='noopener noreferrer';panel.append(go)}
  else{
   const field=document.createElement('textarea');field.readOnly=true;field.value=payload;field.rows=5;field.setAttribute('aria-label','待复制的投稿内容');
   const instruction=document.createElement('p');instruction.textContent='长文无法通过网址自动带入。请先复制全文，再到 GitHub 正文框全选并粘贴；不要仅填写描述，否则无法发布原文。';
   url.searchParams.set('body','请将此提示全部替换为编辑器复制的完整投稿内容（包含 JSON 代码块），再提交。');
   const go=link('第二步：打开 GitHub，粘贴全文后提交',url.href);go.target='_blank';go.rel='noopener noreferrer';go.setAttribute('aria-disabled','true');let copied=false;
   go.onclick=e=>{if(!copied){e.preventDefault();status('请先点击“复制完整稿件”。')}};
   const copy=document.createElement('button');copy.type='button';copy.textContent='第一步：复制完整稿件';copy.onclick=async()=>{try{await navigator.clipboard.writeText(payload);copied=true;go.removeAttribute('aria-disabled');copy.textContent='全文已复制，请在 GitHub 正文中粘贴'}catch{field.focus();field.select();copy.textContent='复制失败，请手动复制完整稿件';const confirm=document.createElement('button');confirm.type='button';confirm.textContent='我已手动复制全文';confirm.onclick=()=>{copied=true;go.removeAttribute('aria-disabled');confirm.remove()};copy.after(confirm)}};
   panel.append(instruction,copy,field,go);

  }
  const hint=document.createElement('p');hint.textContent='提交后可在 GitHub 查看审核状态。';panel.append(hint);
  document.querySelector('main').append(panel);panel.scrollIntoView({behavior:'smooth',block:'nearest'});return true;
 }

 function flattenQuotes(root){
  for(const quote of root.querySelectorAll('blockquote blockquote')){
   // Keep a block boundary while removing the extra quote level.
   const block=document.createElement('div');
   block.append(...quote.childNodes);
   quote.replaceWith(block);
  }
 }
 function clean(html){
  const template=document.createElement('template');template.innerHTML=html;
  const allowed=new Set(['P','DIV','BR','H1','H2','H3','B','STRONG','I','EM','U','UL','OL','LI','BLOCKQUOTE','A','IMG']);
  function walk(parent){for(const el of [...parent.children]){
   if(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH'].includes(el.tagName)){el.remove();continue}
   walk(el);if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);continue}
   const href=el.getAttribute('href'),src=el.getAttribute('src'),alt=el.getAttribute('alt');
   const alignment=el.style.textAlign,lineHeight=el.style.lineHeight,spacing=el.style.marginBottom,indent=el.style.textIndent;
   for(const attr of [...el.attributes])el.removeAttribute(attr.name);
   if(['P','DIV','H1','H2','H3','LI','BLOCKQUOTE'].includes(el.tagName)){
    if(['left','center','right','justify'].includes(alignment))el.style.textAlign=alignment;
    if(['1.5','1.8','2'].includes(lineHeight))el.style.lineHeight=lineHeight;
    if(['0px','12px','24px'].includes(spacing))el.style.marginBottom=spacing;
    if(indent==='2em')el.style.textIndent=indent;
   }
   if(el.tagName==='A'&&href&&/^https?:\/\//i.test(href)){el.href=href;el.rel='noopener noreferrer'}
   if(el.tagName==='IMG'){if(src&&(/^(https?:\/\/)/i.test(src)||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src)&&src.length<=30000||/^images\/submissions\/[a-f0-9]{64}\.jpg$/.test(src)||['gold.svg','images/wolf-of-wall-street.jpg','images/tiandao-tea.jpg'].includes(src))){el.src=src;el.alt=alt||'文章图片';el.loading='lazy'}else el.remove()}
  }}walk(template.content);flattenQuotes(template.content);return template.innerHTML;
 }
 function plain(html){const el=document.createElement('div');el.innerHTML=clean(html);el.querySelectorAll('p,div,h1,h2,h3,li,blockquote,br').forEach(node=>node.append(document.createTextNode('\n')));return el.textContent.trim()}
 function link(text,href){const a=document.createElement('a');a.textContent=text;a.href=href;return a}
 function shareButton(item){
  const share=document.createElement('button');share.type='button';share.className='share-note';share.textContent='分享';share.setAttribute('aria-label','分享「'+item.title+'」');
  share.onclick=async()=>{
   const url=new URL('article.html',location.href);url.searchParams.set('id',item.id);
   try{await navigator.clipboard.writeText(url.href);share.textContent='已复制';status('文章链接已复制',3000);setTimeout(()=>share.textContent='分享',3000)}
   catch{prompt('复制文章链接',url.href)}
  };
  return share;
 }
 function remove(id){
  const item=read().find(item=>item.id===id);if(!item)return;
  if(!confirm('提交这篇文章的删除申请？审核通过后才会从网站移除。'))return;
  prepareSubmission({action:'delete',id:item.id,title:item.title});
 }

 function render(){
  const container=$('#journal-list')||$('#notes .links');if(!container)return;
  let records;try{records=read()}catch{status('无法读取文章，请检查浏览器存储设置。');return}
  container.replaceChildren();
  if(mode==='home'){
   container.classList.remove('journal-list');
   for(const [index,item] of records.slice(0,3).entries()){
    const card=link('','article.html?id='+encodeURIComponent(item.id));card.className='entry';
    const content=document.createElement('div');content.innerHTML=clean(item.html);
    const image=document.createElement('img');image.alt='';image.decoding='async';
    const cover=content.querySelector('img');
    image.src=cover?cover.getAttribute('src'):['images/tiandao-tea.jpg','images/wolf-of-wall-street.jpg','gold.svg'][index];
    const caption=document.createElement('div');
    const time=document.createElement('small');time.textContent=item.time;
    const title=document.createElement('h3');title.textContent=item.title;
    caption.append(time,title);
    const arrow=document.createElement('i');arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';
    card.append(image,caption,arrow);container.append(card);
   }
   if(!records.length){const empty=document.createElement('p');empty.className='home-journal-empty';empty.textContent='还没有日常';container.append(empty)}
   return;
  }
  container.classList.add('journal-list');
  const shownDates=new Set();
  for(const item of records){const card=document.createElement('section');card.className='journal-card';card.id=item.id;
   const meta=document.createElement('time');meta.className='journal-meta';
   const dateTime=timelineTime(item.time);
   if(dateTime.date&&!shownDates.has(dateTime.date)){
    const date=document.createElement('span');date.className='timeline-date';date.textContent=dateTime.date;meta.append(date);
    shownDates.add(dateTime.date);
   }
   const clock=document.createElement('span');clock.className='timeline-clock';clock.textContent=dateTime.clock;meta.append(clock);
   const title=document.createElement('h2');title.textContent=item.title;
   const preview=document.createElement('p');preview.className='journal-preview';preview.textContent=plain(item.html);
   const actions=document.createElement('div');actions.className='journal-actions';actions.append(link('详情','article.html?id='+encodeURIComponent(item.id)));
   const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='删除';del.setAttribute('aria-label','删除「'+item.title+'」');del.onclick=()=>remove(item.id);actions.append(shareButton(item),del);const content=document.createElement('div');content.className='journal-timeline-content';const articleLink=link('','article.html?id='+encodeURIComponent(item.id));articleLink.className='journal-content-link';articleLink.append(title,preview);content.append(articleLink,actions);card.append(meta,content);container.append(card);
  }
  if(!records.length){const empty=document.createElement('p');empty.className='journal-empty';empty.append('还没有日常，',link('写下第一篇 →','editor.html'));container.append(empty)}
 }
 if(mode==='list'){
  const entry=$('.journal-compose-entry');
  if(entry){
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
   let attentionTimer;
   function scheduleAttention(){attentionTimer=setTimeout(()=>{
    if(!document.hidden&&!reduced.matches&&!entry.matches(':hover,:focus-visible'))entry.classList.add('is-attention');
    scheduleAttention();
   },1000+Math.random()*2000)}
   entry.addEventListener('animationend',()=>entry.classList.remove('is-attention'));
   entry.addEventListener('mouseenter',()=>entry.classList.remove('is-attention'));
   entry.addEventListener('focus',()=>entry.classList.remove('is-attention'));
   window.addEventListener('pagehide',()=>{clearTimeout(attentionTimer);entry.classList.remove('is-attention')});
   window.addEventListener('pageshow',()=>{clearTimeout(attentionTimer);scheduleAttention()});
   scheduleAttention();
  }
 }
 if(mode==='list'||mode==='home'){render();window.addEventListener('pageshow',render);window.addEventListener('storage',render);return}
 if(mode==='detail'){
  try{const id=new URLSearchParams(location.search).get('id'),item=read().find(item=>item.id===id),root=$('#journal-detail');
   if(!item){root.append('文章不存在或已删除。',link('返回日常','feed.html'));return}
   document.title=item.title+' · 日常';const title=document.createElement('h1');title.textContent=item.title;const meta=document.createElement('p');meta.className='journal-meta';meta.textContent=item.time;
   const body=document.createElement('div');body.className='journal-body';body.innerHTML=clean(item.html);const actions=document.createElement('div');actions.className='journal-actions';const del=document.createElement('button');del.textContent='删除';del.className='danger';del.onclick=()=>remove(item.id);actions.append(link('编辑','editor.html?edit='+encodeURIComponent(item.id)),shareButton(item),del);root.append(title,meta,body,actions);
  }catch{status('无法读取文章，请检查浏览器存储设置。')}return;
 }
 if(mode!=='editor')return;
 const title=$('#article-title'),body=$('#article-body');let dirty=false,saving=false;
 if(editId){
  try{
   const original=read().find(item=>item.id===editId);
   if(!original)throw Error();
   title.value=original.title;body.innerHTML=clean(original.html);document.title='编辑文章 · 日常';
  }catch{status('文章不存在或无法读取，请返回日常重试。');title.disabled=true;body.contentEditable='false';document.querySelector('[form="journal-form"]').disabled=true;return}
 }
 try{const draft=JSON.parse(localStorage.getItem(draftKey));if(draft){title.value=draft.title||'';body.innerHTML=clean(draft.html||'')}}catch{}
 const saveButton=document.querySelector('[form="journal-form"]');
 function count(){
  const html=clean(body.innerHTML),text=plain(html);
  body.classList.toggle('is-empty',!text.trim()&&!html.includes('<img'));
  $('#word-count').textContent=text.replace(/\s/g,'').length+' 字';
  saveButton.disabled=saving||!title.value.trim()||(!text.trim()&&!html.includes('<img'));
 }
 count();
 function change(){flattenQuotes(body);dirty=true;count();try{localStorage.setItem(draftKey,JSON.stringify({title:title.value,html:clean(body.innerHTML)}))}catch{status('草稿未能保存，请及时保存文章。')}}
 title.oninput=body.oninput=change;
 const toolbarButtons=[...document.querySelectorAll('.editor-toolbar button, .toolbar-history button')];
 const toolbar=document.querySelector('.editor-toolbar');
 const categories=[...toolbar.querySelectorAll('.toolbar-category')];
 for(const category of categories){
  const toggle=category.querySelector('.category-toggle');
  toggle.onmousedown=e=>e.preventDefault();
  toggle.onclick=()=>{
   const opening=toggle.getAttribute('aria-expanded')!=='true';
   for(const item of categories){
    const active=opening&&item===category;
    item.hidden=false;
    item.querySelector('.category-toggle').setAttribute('aria-expanded',String(active));
    item.querySelector('.category-options').hidden=!active;
   }
  };
 }

 function setToolbarDisabled(disabled){
  for(const button of toolbarButtons){
   button.disabled=disabled&&!['undo','redo'].includes(button.dataset.command);
   if(disabled&&button.hasAttribute('aria-pressed'))button.setAttribute('aria-pressed','false');
  }
 }
 const formatButtons=[...document.querySelectorAll('[data-command]')].filter(button=>['bold','italic','underline'].includes(button.dataset.command));
 function updateFormatButtons(){
  const selection=window.getSelection();
  const inside=document.activeElement!==title&&!!selection?.rangeCount&&body.contains(selection.anchorNode)&&body.contains(selection.focusNode);
  for(const button of formatButtons){
   let active=false;
   if(inside){
    try{active=document.queryCommandState(button.dataset.command)}catch{}
   }
   button.setAttribute('aria-pressed',String(active));
  }
 }
 document.addEventListener('selectionchange',updateFormatButtons);
 body.addEventListener('input',updateFormatButtons);
 body.addEventListener('focus',()=>{setToolbarDisabled(false);updateFormatButtons()});
 title.addEventListener('focus',()=>{setToolbarDisabled(true);updateFormatButtons()});
 setToolbarDisabled(document.activeElement===title);
 updateFormatButtons();
 function unwrapQuote(quote,selection){
  const anchor=selection.anchorNode,anchorOffset=selection.anchorOffset;
  const focus=selection.focusNode,focusOffset=selection.focusOffset;
  const block=document.createElement('div');
  block.append(...quote.childNodes);
  quote.replaceWith(block);
  selection.setBaseAndExtent(anchor===quote?block:anchor,anchorOffset,focus===quote?block:focus,focusOffset);
  change();updateFormatButtons();
 }
 body.addEventListener('keydown',e=>{
  if(e.key!=='Backspace'||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  const selection=window.getSelection();
  if(!selection?.rangeCount||!selection.isCollapsed)return;
  const range=selection.getRangeAt(0),node=range.startContainer;
  const element=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
  const quote=element?.closest('blockquote');
  if(!quote||!body.contains(quote))return;
  const before=document.createRange();before.selectNodeContents(quote);
  before.setEnd(range.startContainer,range.startOffset);
  const preceding=before.cloneContents();
  if(preceding.textContent.length||preceding.querySelector('img,br'))return;
  e.preventDefault();unwrapQuote(quote,selection);
 });
 function command(name,value){
  if(document.activeElement===title){
   if(['undo','redo'].includes(name)){document.execCommand(name,false);change();updateFormatButtons()}
   return;
  }
  body.focus();
  if(name==='formatBlock'&&value==='blockquote'){
   const selection=window.getSelection();
   if(selection?.rangeCount){
    const range=selection.getRangeAt(0);
    const node=range.commonAncestorContainer;
    const element=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
    const quote=element?.closest('blockquote');
    if(quote&&body.contains(quote)){
     unwrapQuote(quote,selection);
     return;
    }
   }
  }
  document.execCommand(name,false,value);change();updateFormatButtons();
 }
 document.querySelectorAll('[data-command]').forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>command(b.dataset.command,b.dataset.value)});
 function insert(kind){if(document.activeElement===title)return;const range=window.getSelection().rangeCount?window.getSelection().getRangeAt(0).cloneRange():null;const url=prompt(kind==='link'?'输入链接地址（https://…）':'输入图片地址（https://…）');if(!url)return;if(!/^https?:\/\//i.test(url.trim())){status('请输入以 http:// 或 https:// 开头的地址');return}body.focus();if(range&&body.contains(range.commonAncestorContainer)){const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range)}
  if(kind==='link'&&!window.getSelection().toString()){const a=document.createElement('a');a.href=url.trim();a.textContent=url.trim();command('insertHTML',a.outerHTML)}else command(kind==='link'?'createLink':'insertImage',url.trim());
 }
 document.querySelectorAll('[data-paragraph]').forEach(button=>{
  button.onmousedown=e=>e.preventDefault();
  button.onclick=()=>{
   if(document.activeElement===title)return;
   body.focus();
   const selection=window.getSelection();
   if(!selection?.rangeCount||!body.contains(selection.anchorNode)||!body.contains(selection.focusNode))return;
   let range=selection.getRangeAt(0);
   const selectedBlocks=()=>[...body.querySelectorAll('p,div,h1,h2,h3,li,blockquote')].filter(block=>{
    if(block.querySelector('p,div,h1,h2,h3,li,blockquote'))return false;
    if(range.collapsed){const node=range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer:range.startContainer.parentElement;return node.closest('p,div,h1,h2,h3,li,blockquote')===block}
    return range.intersectsNode(block);
   });
   let blocks=selectedBlocks();
   if(!blocks.length){document.execCommand('formatBlock',false,'p');range=selection.getRangeAt(0);blocks=selectedBlocks()}
   const presets={compact:['1.5','0px'],normal:['1.8','12px'],relaxed:['2','24px']};
   if(button.dataset.paragraph==='indent'){
    const indent=blocks.length&&blocks.every(block=>block.style.textIndent==='2em')?'':'2em';
    for(const block of blocks)block.style.textIndent=indent;
   }else{
    const [lineHeight,marginBottom]=presets[button.dataset.paragraph];
    for(const block of blocks){block.style.lineHeight=lineHeight;block.style.marginBottom=marginBottom}
   }
   change();updateFormatButtons();
  };
 });
 $('#insert-link').onmousedown=e=>e.preventDefault();$('#insert-link').onclick=()=>insert('link');
 const imagePicker=document.createElement('input');imagePicker.type='file';imagePicker.accept='image/jpeg,image/png,image/webp';imagePicker.hidden=true;document.body.append(imagePicker);
 let imageRange=null;
 $('#insert-image').onmousedown=e=>e.preventDefault();
 $('#insert-image').onclick=()=>{
  if(document.activeElement===title)return;
  const selection=window.getSelection();
  imageRange=selection?.rangeCount&&body.contains(selection.anchorNode)?selection.getRangeAt(0).cloneRange():null;
  imagePicker.value='';imagePicker.click();
 };
 imagePicker.onchange=async()=>{
  const file=imagePicker.files[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024){status('请选择 15MB 以内的 JPG、PNG 或 WebP 图片。');return}
  status('正在压缩图片…');
  let bitmap;
  try{
   bitmap=await createImageBitmap(file);
   let encoded='';
   for(const width of [1000,800,600,400]){
    const scale=Math.min(1,width/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.8,.6,.4]){encoded=canvas.toDataURL('image/jpeg',quality);if(encoded.length<=28000)break}
    if(encoded.length<=28000)break;
   }
   if(encoded.length>28000)throw Error('图片较复杂，请选择更小的图片。');
   const image=document.createElement('img');image.src=encoded;image.alt=file.name.replace(/\.[^.]+$/,'');
   if((clean(body.innerHTML)+image.outerHTML).length>58000){status('稿件图片容量已满，请减少图片或缩短正文。');return}
   body.focus();const selection=window.getSelection();
   if(imageRange&&body.contains(imageRange.commonAncestorContainer)){selection.removeAllRanges();selection.addRange(imageRange)}
   else{const range=document.createRange();range.selectNodeContents(body);range.collapse(false);selection.removeAllRanges();selection.addRange(range)}
   command('insertHTML',image.outerHTML+'<p><br></p>');status('图片已插入，将随稿件提交，审核通过后上传 GitHub。',5000);
  }catch(error){status(error.message||'图片处理失败，请重试。')}finally{bitmap?.close()}
 };

 body.addEventListener('paste',e=>{e.preventDefault();const text=e.clipboardData.getData('text/plain');const fragment=document.createElement('div');fragment.textContent=text;command('insertHTML',fragment.innerHTML.replace(/\n/g,'<br>'))});
 $('#journal-form').onsubmit=e=>{e.preventDefault();if(saving)return;const heading=title.value.trim(),html=clean(body.innerHTML);if(!heading){title.focus();status('请填写文章标题');return}if(!plain(html)&&!html.includes('<img')){body.focus();status('请填写文章内容');return}
  if(editId&&!read().some(item=>item.id===editId)){status('文章已被删除，无法提交修改。');return}
  prepareSubmission({action:editId?'update':'create',...(editId?{id:editId}:{}),title:heading,html});

 };
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
})();
