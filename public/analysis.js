const disciplines = {
 team:'D1  团队成员与分工',
 facts:'D2  问题描述、范围与数量',
 containment:'D3  临时遏制、范围与效果',
 cause:'D4  发生与流出根因、验证依据',
 action:'D5  纠正措施、责任与计划',
 evidence:'D6  实施结果与有效性证据',
 prevention:'D7  防止再发与横向展开',
 summary:'D8  关闭确认与经验总结'
};
const chains={occur:'为什么发生',escape:'为什么未检出或未遏制'};
function whySteps(){return Object.entries(chains).flatMap(([key,label])=>Array.from({length:5},(_,i)=>({key:key+i,label,level:i+1})))}
function analysisFields(){return `<div class="bar analysis-tabs">${['问题跟踪','8D 报告','5Why 分析'].map((label,i)=>btn('panel:'+i,label,i?'':'selected')).join('')}</div>`}
function reportFields(x){
 const area=(key)=>field(disciplines[key],key,x[key],'area');
 return `<div class="report-panel" data-panel="1" hidden>${Object.keys(disciplines).map(area).join('')}</div>
 <div class="report-panel" data-panel="2" hidden>${Object.entries(chains).map(([prefix,label])=>`<h3>${label}</h3>`+whySteps().filter(s=>s.key.startsWith(prefix)).map(s=>`<div class="grid">${field('Why '+s.level,s.key,x[s.key],'area')}${field('证据与验证结论',s.key+'Proof',x[s.key+'Proof'],'area')}</div>`).join('')).join('')}</div>
 ${btn('singleExcel',icon('download')+'导出当前报告 Excel')}`
}
function showPanel(i){
 dialog.querySelectorAll('[data-panel]').forEach(el=>el.hidden=el.dataset.panel!==String(i));
 dialog.querySelectorAll('.analysis-tabs button').forEach((b,j)=>{b.classList.toggle('selected',i===j);b.setAttribute('aria-pressed',String(i===j))});
}
function distribution(title,items,key,unit){
 const groups=new Map();
 for(const x of items){const label=x[key]||'未填写';groups.set(label,(groups.get(label)||0)+1)}
 const sorted=[...groups].sort((a,b)=>b[1]-a[1]);
 return `<section>${titleBar(title,`<small>${items.length} ${unit}</small>`)}<div class="bars">${sorted.map(([label,n])=>`<div><span>${esc(label)}</span><meter min="0" max="${items.length}" value="${n}" aria-label="${esc(label)}"></meter><strong>${n}</strong></div>`).join('')||empty}</div></section>`
}
function dashboard(){
 const counts=Object.keys(verdicts).map(k=>[verdicts[k],data.audits.reduce((sum,a)=>sum+checks.filter((_,j)=>a['v'+j]===k).length,0)]);
 return `${titleBar('质量看板',btn('boardExcel',icon('download')+'导出工作簿'))}<div class="grid board">${distribution('问题来源',data.cases,'source','条问题')}${distribution('未关闭风险',subset('open'),'risk','条问题')}</div><div class="bar audit-counts"><a href="#audits">过程审核 · ${data.audits.length} 份</a>${counts.map(([label,n])=>`<span>${label} <b>${n}</b></span>`).join('')}</div>`
}
