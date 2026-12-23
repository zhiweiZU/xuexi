let excelLoader;
function loadExcel(){
 if(!excelLoader)excelLoader=new Promise((resolve,reject)=>{
 const script=document.createElement('script');script.src='exceljs.min.js';script.onload=()=>window.ExcelJS?resolve(window.ExcelJS):reject(Error());script.onerror=reject;document.head.append(script)
 });return excelLoader;
}
function sheet(book,name,headers,widths,values){
 const ws=book.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]});
 ws.columns=headers.map((header,i)=>({header,width:widths[i]}));
 ws.autoFilter={from:{row:1,column:1},to:{row:1,column:headers.length}};
 for(const row of values){if(row.some(v=>typeof v==='string'&&v.length>32767))throw new RangeError();ws.addRow(row)}
 ws.eachRow((row,i)=>{let height=1;row.eachCell((cell,j)=>{
 cell.alignment={vertical:'middle',wrapText:true};
 cell.font={name:'Microsoft YaHei',size:10,bold:i===1,color:{argb:i===1?'FFFFFFFF':'FF19283A'}};
 cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:i===1?'FF184F67':i%2?'FFF0F6FA':'FFFFFFFF'}};
 height=Math.max(height,cell.text.split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil(s.length*2/(widths[j-1]-2))),0))
 });row.height=Math.min(405,18*height+10)});
}
async function workbook(mode,button){
 let list=mode==='filtered'?visibleCases():data.cases;
 if(mode==='single'){
 const form=dialog.querySelector('form');if(!form.reportValidity())return;
 list=[{id:form.dataset.id||'草稿',auditId:form.dataset.audit,auditEvidence:form.dataset.proof,...Object.fromEntries(new FormData(form))}];
 }
 if(!list.length&&mode!=='board')return notify('没有可导出的问题');
 const snapshot=data;button.disabled=true;
 try{
 const Excel=await loadExcel(),book=new Excel.Workbook();
 sheet(book,'问题清单',['编号','问题','来源','过程 / 产品','责任人','风险','阶段','截止日','审核编号','原始证据'],[22,42,18,26,18,10,16,16,22,40],list.map(x=>[x.id,x.title,x.source,x.process,x.owner,x.risk,stages[x.stage],x.due,x.auditId,x.auditEvidence]));
 sheet(book,'8D 报告',['编号','问题','步骤','记录'],[22,32,38,68],list.flatMap(x=>Object.entries(disciplines).map(([k,label])=>[x.id,x.title,label,x[k]])));
 sheet(book,'5Why 分析',['编号','问题','原因链','层级','原因','证据与验证结论'],[22,32,28,12,42,48],list.flatMap(x=>whySteps().map(s=>[x.id,x.title,s.label,s.level,x[s.key],x[s.key+'Proof']])));
 if(mode==='board'){
 sheet(book,'过程审核',['编号','日期','过程','审核员','项目','结果','证据','关联问题','阶段'],[22,16,26,16,46,14,40,22,18],snapshot.audits.flatMap(a=>checks.map((q,j)=>{const x=snapshot.cases.find(c=>c.auditId===a.id&&c.item===String(j));return [a.id,a.date,a.title,a.auditor,q,verdicts[a['v'+j]],a['e'+j],x?.id,stages[x?.stage]]})));
 sheet(book,'PFMEA',['失效模式','影响与控制','S','O','D','RPN','措施与验证'],[32,52,8,8,8,10,52],snapshot.risks.map(x=>[x.title,x.cause,+x.s,+x.o,+x.d,x.s*x.o*x.d,x.plan]));
 }
 download(({board:'质量工作台',filtered:'问题筛选',single:'8D与5Why'})[mode]+'-'+today()+'.xlsx',await book.xlsx.writeBuffer());
 }catch(err){excelLoader=null;alert(err instanceof RangeError?'内容过长，请将每个单元格限制在 32767 字符以内。':'工作簿生成失败，请刷新页面后重试。')}finally{button.disabled=false}
}
