"""Build the 2.5 starter pack with Python 3.12 and XlsxWriter 3.3.7.
Run from the repository root. Optional argument: local export directory.
"""
import base64
import datetime
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

import xlsxwriter
from workbook_content import forms

GROUPS = {'inspection':'检验与测量','analysis':'数据统计与分析','control':'风险与过程控制',
          'solving':'问题解决与改善','team':'协同与管理'}
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
STAMP = datetime.datetime(2026,12,25)


def styling(book):
    def style(fill='FFFFFF', color='203C37', size=10, bold=False, centered=False, num=None):
        props = {'font_name':'Microsoft YaHei','font_size':size,'bold':bold,'valign':'vcenter',
                 'align':'center' if centered else 'left','text_wrap':True, 'indent':0 if centered else 1,
                 'font_color':'#'+color,'bg_color':'#'+fill,'border':1,'border_color':'#DBE6E2'}
        if num:
            props['num_format']=num
        return book.add_format(props)
    return dict(title=style('113F39','FFFFFF',15,True),note=style('DFEFE7','205643'),
                label=style('EDF4F2','12604D',10,True),header=style('176753','FFFFFF',10,True,True),
                warn=style('FFF2D9','704712'),sub=style('F5F8FA','355D66'),style=style)


def add_plot(book, sheet, form, example, end):
    key=form['key']
    if key not in ['pareto','histogram','scatter']:
        return
    # Keep graphs below input so the form remains printable and editable.
    name=sheet.get_name()
    def data(col):
        return [name,5,col,(4+len(form['rows'])) if example else end-1,col]
    color='#17765D'
    if key=='scatter':
        chart=book.add_chart({'type':'scatter','subtype':'straight_with_markers'})
        chart.add_series({'name':'配对观测','categories':data(2),'values':data(4),
                          'line':{'none':True},'marker':{'type':'circle','size':6,'fill':{'color':color},'border':{'color':color}}})
        chart.set_title({'name':'成对观测散布图'})
        chart.set_x_axis({'name':'X 数值（见 B 列）'})
        chart.set_y_axis({'name':'Y 数值（见 D 列）'})
        chart.set_legend({'none':True})
    elif key=='histogram':
        chart=book.add_chart({'type':'column'})
        chart.add_series({'name':'频数','categories':data(2),'values':data(3),'gap':0,
                          'fill':{'color':color},'border':{'color':'white'}})
        chart.set_title({'name':'孔径频数分布（mm）'})
        chart.set_y_axis({'name':'频数','min':0})
        chart.set_legend({'none':True})
    else:
        chart=book.add_chart({'type':'column'})
        chart.add_series({'name':'发生次数','categories':data(0),'values':data(1),'gap':25,'fill':{'color':color}})
        line=book.add_chart({'type':'line'})
        line.add_series({'name':'累计占比','categories':data(0),'values':data(3),'y2_axis':True,
                         'line':{'color':'#C27721','width':2.5},'marker':{'type':'circle','size':5}})
        line.set_y2_axis({'min':0,'max':1,'num_format':'0%','major_unit':.2})
        chart.combine(line)
        chart.set_title({'name':'缺陷次数与累计占比'})
        chart.set_y_axis({'min':0,'name':'发生次数'})
        chart.set_legend({'position':'bottom'})
    chart.set_size({'width':750,'height':282})
    chart.show_blanks_as('gap')
    sheet.insert_chart(end+1,0,chart,{'x_offset':5})
    sheet.print_area(0,0,end+16,len(form['columns'])-1)


def setup(sheet):
    sheet.hide_gridlines(2)
    sheet.set_landscape()
    sheet.set_paper(9)
    sheet.fit_to_pages(1,1)
    sheet.set_margins(.3,.3,.45,.45)
    sheet.set_footer('&LQ-Workbench   /   质量工程资料库&R&P / &N')


def records(book,f,s,example):
    name='填写示例' if example else '空白表单'
    w=book.add_worksheet(name)
    setup(w)
    w.freeze_panes(5,1)
    w.set_tab_color('#176753' if example else '#337DB3')
    w.repeat_rows(0,4)
    cols=len(f['columns'])
    n=len(f['rows']) if example else f['size']
    end=n+5
    w.set_row(0,35)
    w.merge_range(0,0,0,cols-1,f"{f['title']}    /    {name}",s['title'])
    w.set_row(1,34)
    w.merge_range(1,0,1,cols-1,f['text'],s['note'])
    w.set_row(2,26)
    w.merge_range(2,0,2,cols-1,'以下为虚构示例，请切换到「空白表单」填写。' if example else '填写白色与浅灰色区域。浅绿色由公式计算。使用前请核对单位、适用文件及版本。',s['warn'] if example else s['sub'])
    w.set_row(3,28)
    split=cols//2
    w.merge_range(3,0,3,split-1,'对象 / 项目     '+('教学案例' if example else '_____________________'),s['label'])
    w.merge_range(3,split,3,cols-1,'日期 / 编制 / 复核     '+('演示记录' if example else '________________________'),s['label'])
    w.set_row(4,34)
    for j,h in enumerate(f['columns']):
        letter=chr(65+j)
        longest=max([len(str(r[j])) for r in f['rows'] if r[j] is not None]+[0])
        width=min(32,max(17,len(h)*2+5,longest*1.55,122/cols))
        w.set_column(j,j,width)
        w.write(4,j,h,s['header'])
        numeric=f['nums'].get(letter)
        formula=f['calculations'].get(letter)
        formats=[s['style'](bg,'213F3A',centered=bool(numeric),num=numeric) for bg in ['FFFFFF','F5F8FA']]
        computed=s['style']('E3F4EB','155443',bold=True,centered=True,num=numeric)
        if letter in f['lists']:
            w.data_validation(5,j,end-1,j,{'validate':'list','source':f['lists'][letter],
                'error_title':'请核对选项','error_message':'请从下拉列表中选择适用值。'})
        count_cols={'check':'CDEFGH','stratify':'DE','pareto':'B','histogram':'D','aql':'EFGHI','contain':'CDE'}
        if letter in count_cols.get(f['key'],''):
            w.data_validation(5,j,end-1,j,{'validate':'integer','criteria':'>=','value':0,
                'error_message':'数量必须为非负整数。'})
        for i in range(n):
            r=5+i
            w.set_row(r,44 if example else 30)
            if formula:
                expr= '='+formula[0].replace('@',str(r+1)).replace('#',str(end))
                w.write_formula(r,j,expr,computed,formula[1][i] if example else '')
            else:
                value=None
                if example:
                    value=f['rows'][i][j]
                elif i<len(f['labels']):
                    if j==0:
                        value=f['labels'][i]
                    elif j==1 and f['key'] in ('5w2h','pdca','qc7'):
                        value=f['rows'][i][1]
                fmt=formats[i%2]
                if f['key']=='kpi' and example and j in (4,5) and i!=1:
                    fmt=s['style'](num='0.00%')
                w.write(r,j,value,fmt)
    if f['key'] not in ('pdca','5w2h','qc7','histogram'):
        w.autofilter(4,0,end-1,cols-1)
    w.print_area(0,0,end-1,cols-1)
    add_plot(book,w,f,example,end)
    if f['key']=='cost':
        w.merge_range(end+1,0,end+1,cols-1,'按成本类别汇总    /    元',s['header'])
        for i,label in enumerate(['预防','鉴定','内部损失','外部损失','损失小计','质量成本合计']):
            row=end+2+i
            w.set_row(row,25)
            w.merge_range(row,0,row,2,label,s['label'])
            expr=f'=SUMIF($C$6:$C${end},A{row+1},$H$6:$H${end})' if i<4 else (f'=SUM(D{end+5}:D{end+6})' if i==4 else f'=SUM(D{end+3}:D{end+6})')
            w.write_formula(row,3,expr,s['style']('E3F4EB',num='#,##0.00'),[480,400,280,600,880,1760][i] if example else 0)
        w.print_area(0,0,end+7,cols-1)


def make(f):
    buf=io.BytesIO()
    with xlsxwriter.Workbook(buf,{'in_memory':True}) as book:
        book.set_properties({'title':f['title'],'author':'Q-Workbench','created':STAMP})
        style=styling(book)
        records(book,f,style,True)
        records(book,f,style,False)
        w=book.add_worksheet('使用说明')
        setup(w)
        w.set_column(0,0,19)
        w.set_column(1,1,90)
        w.set_row(0,36)
        w.merge_range('A1:B1',f['title']+'    /    使用说明',style['title'])
        for idx,(k,v) in enumerate([('所属能力',GROUPS[f['skill']]),('使用场景',f['text']),('填写方法',f['how']),('复核要点',f['tip']),('使用范围','供学习与工作记录参考。示例数据均为虚构，实际判定以现行受控文件、合同及授权为准。'),('资料版本','Q-Workbench   /   1.0   ·   下载后另存副本填写，保留原始模板。')],1):
            w.set_row(idx,65 if idx in (3,4,5) else 42)
            w.write(idx,0,k,style['label'])
            w.write(idx,1,v,style['warn'] if idx==4 else style['sub'])
    return buf.getvalue()


def build():
    data=[]
    if OUT:
        OUT.mkdir(parents=True,exist_ok=True)
    for f in forms:
        file=make(f)
        assert 0<len(file)<256*1024
        entry={k:f[k] for k in ['key','title','code','skill','roles','tags','tasks','text','how','tip']}
        entry['xlsx']=base64.b64encode(file).decode('ascii')
        data.append(entry)
    target=Path(__file__).resolve().parents[1]/'src'/'tool-pack.js'
    target.write_text('// Generated by scripts/build_workbooks.py. XLSX attachments stay inside the Worker.\nexport const toolPack = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n',encoding='utf-8',newline='\n')
    if OUT:
        with ZipFile(OUT/'质量工具实用模板-22份.zip','w') as archive:
            for i,entry in enumerate(data,1):
                name=GROUPS[entry['skill']]+f"/{i:02} {entry['title']}.xlsx"
                archive.writestr(ZipInfo(name,STAMP.timetuple()[:6]),base64.b64decode(entry['xlsx']),compress_type=ZIP_DEFLATED)
    print(len(data),'workbooks generated')


if __name__=='__main__':
    build()
