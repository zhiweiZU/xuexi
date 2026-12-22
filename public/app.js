const pages = {overview:'工作台',standards:'体系与条款',closure:'问题闭环',toolbox:'质量工具',library:'资料库'};
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const toast = message => { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(window.__toast); window.__toast=setTimeout(()=>el.classList.remove('show'),2600); };
const CASES_KEY='q-workbench-demo-cases-v2';
const stageMeta={root:{label:'根因分析',cls:'red-stage',symbol:'!'},action:{label:'措施执行',cls:'amber-stage',symbol:'↻'},verify:{label:'有效性验证',cls:'blue-stage',symbol:'✓'},closed:{label:'已关闭',cls:'closed-stage',symbol:'✓'}};
const demoCases=[
  {id:'Q-D001',title:'壳体尺寸超差 · 客户退货',process:'机加工 · 特性尺寸 Ø24.00 ±0.10 mm',source:'客户投诉',risk:'高',stage:'root',owner:'质量工程',updatedAt:'12/22 09:42'},
  {id:'Q-D002',title:'焊点外观一致性波动',process:'焊装 · 过程能力趋势异常',source:'过程监控',risk:'中',stage:'action',owner:'制造质量',updatedAt:'12/21 15:10'},
  {id:'Q-D003',title:'供应商来料批次混料',process:'供应链 · 追溯与隔离',source:'来料异常',risk:'中',stage:'verify',owner:'供应商质量',updatedAt:'12/20 11:28'},
  {id:'Q-D004',title:'终检漏检风险 · 标签错贴',process:'总装 · 防错验证待完成',source:'内部审核',risk:'低',stage:'verify',owner:'过程质量',updatedAt:'12/19 16:42'}
];
function loadCases(){try{const saved=JSON.parse(localStorage.getItem(CASES_KEY)||'null');if(Array.isArray(saved)&&saved.every(x=>x&&x.id&&x.title&&stageMeta[x.stage]))return saved;}catch(_){}return demoCases.map(x=>({...x}));}
let cases=loadCases();
let activeCaseFilter='all';
function storeCases(){try{localStorage.setItem(CASES_KEY,JSON.stringify(cases));return true;}catch(_){toast('浏览器未能保存记录，请检查本机存储设置。');return false;}}
function showPage(page){
  if(!pages[page]) page='overview';
  $$('.page').forEach(el=>el.classList.toggle('active',el.id==='page-'+page));
  $$('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  $('#pageCrumb').textContent=pages[page]; history.replaceState(null,'','#'+page);
  $('#sidebar').classList.remove('open'); window.scrollTo({top:0,behavior:'smooth'});
}
function openModal(){ $('#modalBackdrop').hidden=false; setTimeout(()=>$('#caseForm input[name=title]').focus(),40); }
function closeModal(){ $('#modalBackdrop').hidden=true; }
$$('[data-page]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();showPage(el.dataset.page)}));
$$('[data-toast]').forEach(el=>el.addEventListener('click',()=>toast(el.dataset.toast)));
$$('[data-open-modal]').forEach(el=>el.addEventListener('click',openModal));
$('#closeModal').addEventListener('click',closeModal); $('#cancelModal').addEventListener('click',closeModal);
$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop') closeModal()});
$('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
$('#caseForm .form-disclaimer').textContent='演示记录保存在当前浏览器，不会上传到服务器；请勿填写敏感信息。';
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus()}if(e.key==='Escape')closeModal()});
function filterLibrary(query,kind='all'){ $$('.resource-card',$('#resourceGrid')).forEach(card=>{const a=kind==='all'||card.dataset.kind===kind;const b=!query||card.textContent.toLowerCase().includes(query.toLowerCase());card.style.display=a&&b?'flex':'none'}); }
$('#globalSearch').addEventListener('input',e=>{const q=e.target.value.trim();if(!q)return;showPage('library');$('#librarySearch').value=q;filterLibrary(q)});
$('#librarySearch').addEventListener('input',e=>filterLibrary(e.target.value));
$$('[data-libfilter]').forEach(btn=>btn.addEventListener('click',()=>{$$('[data-libfilter]').forEach(x=>x.classList.remove('active'));btn.classList.add('active');filterLibrary($('#librarySearch').value,btn.dataset.libfilter)}));
$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.classList.remove('selected'));btn.classList.add('selected');const f=btn.dataset.filter;let n=0;$$('.issue-row').forEach(row=>{const yes=f==='all'||row.dataset.stage===f;row.style.display=yes?'grid':'none';if(yes)n++});$('#emptyState').hidden=n!==0}));
const num=id=>Number.parseFloat($(id).value);
function calculate(){const usl=num('#usl'),lsl=num('#lsl'),mean=num('#mean'),sigma=num('#sigma');if(!(usl>lsl&&sigma>0&&Number.isFinite(mean))){toast('请检查规格上下限、均值和标准差。');return}const cp=(usl-lsl)/(6*sigma),cpu=(usl-mean)/(3*sigma),cpl=(mean-lsl)/(3*sigma),cpk=Math.min(cpu,cpl);$('#cpValue').textContent=cp.toFixed(2);$('#cpuValue').textContent=cpu.toFixed(2);$('#cplValue').textContent=cpl.toFixed(2);$('#cpkValue').textContent=cpk.toFixed(2);$('#cpMeter').style.width=Math.min(100,Math.max(8,cp/2*100))+'%';$('#cpkMeter').style.width=Math.min(100,Math.max(8,cpk/2*100))+'%'}
$('#calculateCpk').addEventListener('click',calculate);['#usl','#lsl','#mean','#sigma'].forEach(id=>$(id).addEventListener('change',calculate));
function escapeHtml(v){return String(v).replace(/[&<>\x27\x22]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
$('#caseForm').addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.target);const title=data.get('title').trim();if(!title)return;const id='Q-'+String(2409+Math.max(0,$$('.issue-row').length-4)).padStart(4,'0');const risk=data.get('risk');const priority=risk==='高'?'high-priority':risk==='低'?'low-priority':'medium-priority';const riskClass=risk==='高'?'high-risk':risk==='低'?'low-risk':'medium-risk';const row=document.createElement('article');row.className='issue-row';row.dataset.stage='root';row.innerHTML='<div class="issue-title"><span class="priority-dot '+priority+'"></span><span><strong>'+escapeHtml(title)+'</strong><small>'+id+' · '+escapeHtml(data.get('process')||'待补充过程')+'</small></span></div><span>'+escapeHtml(data.get('source'))+' <small>新建记录</small></span><span><b class="case-stage red-stage">根因分析</b></span><span>待分配</span><span>刚刚</span><span class="risk-tag '+riskClass+'">'+escapeHtml(risk)+'</span>';$('#issueRows').prepend(row);const count=6+$$('.issue-row').length-4;$('#openCount').textContent=String(count).padStart(2,'0');$('#closureTotal').textContent=String(count).padStart(2,'0');closeModal();e.target.reset();toast('问题已创建，已进入根因分析阶段。');showPage('closure')});
const initial=(location.hash||'#overview').slice(1);showPage(pages[initial]?initial:'overview');calculate();
