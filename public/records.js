(function(){
  let activeFilter='all';
  const riskClass=risk=>risk==='高'?'high':risk==='低'?'low':'medium';
  const count=stage=>cases.filter(item=>item.stage===stage).length;
  function render(){
    const visible=cases.filter(item=>activeFilter==='all'||item.stage===activeFilter);
    $('#issueRows').innerHTML=visible.map(item=>{
      const stage=stageMeta[item.stage];
      const next=item.stage==='closed'?'重新打开':'推进到'+(item.stage==='root'?'措施执行':item.stage==='action'?'有效性验证':'已关闭');
      const risk=riskClass(item.risk);
      return '<article class="issue-row" data-stage="'+item.stage+'"><div class="issue-title"><span class="priority-dot '+risk+'-priority"></span><span><strong>'+escapeHtml(item.title)+'</strong><small>'+escapeHtml(item.id)+' · '+escapeHtml(item.process||'待补充过程')+'</small></span></div><span>'+escapeHtml(item.source)+' <small>演示记录</small></span><span><button type="button" class="case-stage '+stage.cls+'" data-step-case="'+escapeHtml(item.id)+'" title="点击'+next+'">'+stage.label+'</button></span><span>'+escapeHtml(item.owner||'待分配')+'</span><span>'+escapeHtml(item.updatedAt||'刚刚')+'</span><span class="risk-tag '+risk+'-risk">'+escapeHtml(item.risk)+'</span></article>';
    }).join('');
    $('#emptyState').hidden=visible.length>0;
    const open=cases.filter(item=>item.stage!=='closed').length;
    $('#closureTotal').textContent=String(open).padStart(2,'0');
    $('#openCount').textContent=String(open).padStart(2,'0');
    $('#rootCount').textContent=String(count('root')).padStart(2,'0');
    $('#actionCount').textContent=String(count('action')).padStart(2,'0');
    $('#verifyCount').textContent=String(count('verify')).padStart(2,'0');
    $('#allCount').textContent=String(cases.length).padStart(2,'0');
    $('#rootTabCount').textContent=String(count('root')).padStart(2,'0');
    $('#actionTabCount').textContent=String(count('action')).padStart(2,'0');
    $('#verifyTabCount').textContent=String(count('verify')).padStart(2,'0');
    $('#closedTabCount').textContent=String(count('closed')).padStart(2,'0');
    $('#dashboardCases').innerHTML=cases.filter(item=>item.stage!=='closed').slice(0,3).map(item=>{
      const stage=stageMeta[item.stage];
      const symbolClass=item.stage==='root'?'red-symbol':item.stage==='action'?'amber-symbol':'blue-symbol';
      return '<article class="case-row"><span class="case-symbol '+symbolClass+'">'+stage.symbol+'</span><div class="case-main"><div><strong>'+escapeHtml(item.title)+'</strong><span class="case-id">'+escapeHtml(item.id)+'</span></div><p>'+escapeHtml(item.process)+'</p></div><span class="case-stage '+stage.cls+'">'+stage.label+'</span><span class="case-owner">'+escapeHtml(item.owner||'待分配')+'</span><span class="case-date">'+escapeHtml(item.updatedAt||'刚刚')+'</span></article>';
    }).join('');
  }
  document.addEventListener('click',event=>{
    const filterButton=event.target.closest('[data-filter]');
    if(filterButton){
      event.preventDefault();event.stopImmediatePropagation();
      $$('[data-filter]').forEach(button=>button.classList.toggle('selected',button===filterButton));
      activeFilter=filterButton.dataset.filter;render();return;
    }
    const stepButton=event.target.closest('[data-step-case]');
    if(stepButton){
      event.preventDefault();event.stopImmediatePropagation();
      const item=cases.find(record=>record.id===stepButton.dataset.stepCase);if(!item)return;
      const stages=['root','action','verify','closed'];
      item.stage=item.stage==='closed'?'root':stages[stages.indexOf(item.stage)+1];item.updatedAt='刚刚';
      storeCases();render();
      toast(item.stage==='closed'?item.id+' 已关闭。':item.id+' 已推进到“'+stageMeta[item.stage].label+'”。');return;
    }
    if(event.target.closest('#exportCases')){
      event.preventDefault();event.stopImmediatePropagation();
      const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),scope:'本机演示记录',cases},null,2)],{type:'application/json;charset=utf-8'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='quality-workbench-demo-cases.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已导出当前浏览器中的演示记录。');return;
    }
    if(event.target.closest('#resetCases')){
      event.preventDefault();event.stopImmediatePropagation();
      if(!window.confirm('恢复初始演示记录？本机新增的演示记录和阶段变更会被清除。'))return;
      cases=demoCases.map(item=>({...item}));storeCases();activeFilter='all';
      $$('[data-filter]').forEach(button=>button.classList.toggle('selected',button.dataset.filter==='all'));
      render();toast('演示记录已恢复。');
    }
  },true);
  $('#caseForm').addEventListener('submit',event=>{
    event.preventDefault();event.stopImmediatePropagation();
    const form=new FormData(event.target),title=String(form.get('title')||'').trim();if(!title)return;
    const next=cases.reduce((max,item)=>Math.max(max,Number(String(item.id).split('D').pop())||0),0)+1;
    cases.unshift({id:'Q-D'+String(next).padStart(3,'0'),title,source:String(form.get('source')||'其他'),risk:String(form.get('risk')||'中'),process:String(form.get('process')||'').trim()||'待补充过程',owner:'待分配',stage:'root',updatedAt:'刚刚'});
    storeCases();activeFilter='all';$$('[data-filter]').forEach(button=>button.classList.toggle('selected',button.dataset.filter==='all'));
    render();closeModal();event.target.reset();showPage('closure');toast('问题已保存在当前浏览器，并进入根因分析阶段。');
  },true);
  render();
})();
