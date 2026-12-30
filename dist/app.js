const $=s=>document.querySelector(s),dlg=$('dialog'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),icon=i=>'<i data-lucide="'+i+'"></i>',icons=()=>lucide.createIcons(),params=new URLSearchParams(location.search)
let vi=params.get('lang')==='vi',m=0,state=null,book,sheet,headers,filename
const t=(a,b)=>vi?b:a,num=(x,k=2)=>x==null?'—':x.toLocaleString(vi?'vi-VN':'en-US',{minimumFractionDigits:k,maximumFractionDigits:k,useGrouping:false}),names=()=>t(['QC analytical trends','Stability trends','Process control','OOS & OOT','Yield & loss'],['Xu hướng QC','Độ ổn định','Kiểm soát quá trình','OOS & OOT','Hiệu suất & hao hụt']),desc=()=>t(['Track test results, variability and specification limits.','Measure change over time with a fitted trend line.','Find process shifts with individuals and moving range charts.','Screen for results outside specifications or historical trends.','Compare input and output across manufacturing batches.'],['Theo dõi kết quả kiểm nghiệm, độ biến thiên và giới hạn tiêu chuẩn.','Đánh giá sự thay đổi theo thời gian bằng hồi quy tuyến tính.','Theo dõi quá trình bằng biểu đồ cá thể và khoảng biến thiên trượt.','Phát hiện kết quả ngoài tiêu chuẩn hoặc lệch xu hướng lịch sử.','So sánh đầu vào và đầu ra giữa các lô sản xuất.']),symbols=['flask-conical','chart-no-axes-combined','activity','triangle-alert','factory'],colors=['#008779','#3066d2','#7452cc','#d17a15','#087c9a'],badge=i=>'<span class="icon" style="--accent:'+colors[i]+'">'+icon(symbols[i])+'</span>',importText=()=>t('Analyze Excel','Phân tích Excel'),demoText=()=>t('Demo datasets','Dữ liệu mẫu'),method=()=>t('Methods','Phương pháp'),privacy=()=>t('Files stay in this tab. Closing or refreshing it clears your data.','Tệp chỉ được xử lý trong thẻ này. Đóng hoặc tải lại thẻ sẽ xóa dữ liệu.'),caution=()=>t('Exploratory screening only. Verify the data and rules against your approved procedure before making quality decisions.','Chỉ dùng để sàng lọc. Xác minh dữ liệu và quy tắc theo quy trình đã phê duyệt trước khi ra quyết định chất lượng.'),spec=()=>t('Specification limits','Giới hạn tiêu chuẩn'),signal=()=>t('Signals','Cảnh báo'),meanText=()=>t('Mean','Trung bình'),months=()=>t('Month','Tháng'),batch=()=>t('Batch','Lô'),result=()=>t('Result','Kết quả'),yieldText=()=>t('Yield','Hiệu suất'),loss=()=>t('Loss','Hao hụt'),demoTextShort=()=>t('Demo data','Dữ liệu mẫu')
function drawHeader(){
 document.documentElement.lang=vi?'vi':'en'
 $('header').innerHTML=`<div class="wrap spread"><button class="brand" onclick="home()"><svg viewBox="0 0 42 42" fill="none"><rect width="42" height="42" rx="12" fill="#007e73"/><path d="M7 28L16 18L23 24L34 11" stroke="white" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="34" cy="11" r="3.4" fill="#94f5cf"/><path d="M15 32L21 30L27 32L35 23" stroke="#75d6c4" stroke-width="2.5" stroke-linecap="round"/></svg>HT TrendLab</button><nav><button onclick="home(true)">${t('Analysis modules','Mô-đun phân tích')}</button><button onclick="demos()">${demoText()}</button><button onclick="methods()">${method()}</button></nav><div class="row"><button class="lang" onclick="vi=!vi;render()">${icon('globe')}${vi?'VI':'EN'}${icon('chevron-down')}</button><button class="btn primary small" onclick="start()">${icon('file-spreadsheet')}${importText()}</button></div></div>`
 $('footer').innerHTML=`<div class="wrap spread"><b>HT TrendLab &nbsp; v1.0</b><div class="row"><button onclick="methods()">${method()}</button><button onclick="demos()">${demoText()}</button><button onclick="modal(t('Privacy','Quyền riêng tư'),'<p>'+privacy()+'</p><p>'+t('No workbook upload or tracking. Downloaded reports remain on your device.','Không tải tệp lên máy chủ hoặc theo dõi người dùng. Báo cáo đã tải xuống vẫn còn trên thiết bị.')+'</p>')">${t('Privacy','Quyền riêng tư')}</button></div></div>`
}
function home(scroll=false){state=null;book=null;sheet=null;render();scroll?$('#modules').scrollIntoView():window.scrollTo(0,0)}
function render(){drawHeader();if(state){workspace();return}
let waves=Array.from({length:42},(_,i)=>`<path d="M-30 ${485+i*3} C340 ${730-i*5} 580 ${185+i*10} 944 ${418+i*4} S1330 ${230+i*7} 1490 ${35+i*6}"/>`).join('')
$('main').innerHTML=`<section class="hero"><svg class="waves" viewBox="0 0 1440 580" preserveAspectRatio="none" fill="none" stroke="#10ac9d" opacity=".29" stroke-dasharray="1 6" stroke-linecap="round" stroke-width="1.4">${waves}</svg><div class="wrap"><div><div class="kicker">${t('Quality analytics platform','Nền tảng phân tích chất lượng')}</div><h1>${t('Quality trends,','Xu hướng QC,')}<br><em>${t('made clear.','rõ từng điểm.')}</em></h1><p class="lead">${t('Turn Excel data into QC trends, control charts, and professional PDF reports. Free and private, right in your browser.','Phân tích dữ liệu Excel, lập biểu đồ kiểm soát và xuất báo cáo PDF chuyên nghiệp. Miễn phí và riêng tư ngay trên trình duyệt.')}</p><div class="row"><button class="btn primary" onclick="start()">${icon('file-spreadsheet')}${importText()}</button><button class="btn" onclick="useDemo(0)">${icon('circle-play')}${t('Try demo','Thử dữ liệu mẫu')}</button></div><div class="note">${icon('shield-check')}${t('Your files never leave your device','Tệp luôn nằm trên thiết bị của bạn')}</div></div><div class="panel preview"><div class="spread"><h3>${t('Assay trend','Xu hướng hàm lượng')} (%)</h3><span class="pill">${demoTextShort()}</span></div><div id="sample"></div></div></div></section><section class="wrap modules" id="modules"><div class="spread"><h2>${t('Analysis modules','Mô-đun phân tích')}</h2><button class="link" onclick="demos()">${icon('database')}${demoText()}</button></div><div class="tiles">${names().map((name,i)=>`<button class="tile" style="--accent:${colors[i]}" onclick="start(${i})"><div class="spread">${badge(i)}${icon('chevron-right')}</div><strong>${name}</strong><p>${desc()[i]}</p></button>`).join('')}</div></section>`
const a=analyze(demo(0),0,97,103,30)
$('#sample').innerHTML=metrics([[t('Batches','Số lô'),30],[meanText(),num(a.mean)+'%'],['OOS',a.oos,true]])+'<div id="example"></div>'
plot($('#example'),a,{mode:0,lo:97,hi:103,unit:'%'},true);icons()}
function metrics(list){return '<div class="metrics">'+list.map(([k,v,w])=>`<div class="metric"><small>${k}</small><b class="${w?'warn':''}">${esc(v)}</b></div>`).join('')+'</div>'}
function modal(title,html){dlg.innerHTML=`<div class="spread"><h2>${title}</h2><button aria-label="Close" onclick="dlg.close()">${icon('x')}</button></div>`+html;icons();if(!dlg.open)dlg.showModal()}
function demos(){modal(demoText(),names().map((s,i)=>`<button class="choice" onclick="useDemo(${i})">${badge(i)}${s}<small>${demoY[i].length} ${t('rows','dòng')}</small></button>`).join(''))}
function useDemo(i){dlg.close();m=i;state={mode:i,rows:demo(i),lo:limits[i][0],hi:limits[i][1],n:i>1&&i<4?20:demoY[i].length,unit:i===2?'mg':'%',demo:true};render();window.scrollTo(0,0)}
function rules(i){return t(['Arithmetic mean, sample SD (n − 1) and relative SD (100 × SD / |mean|).','Ordinary least squares over elapsed months for one batch and condition. Slope is change per month. No expiry estimate.','Individuals limits = baseline mean ± 3 × average moving range / 1.128. MR = absolute consecutive change. MR upper limit = 3.267 × baseline average MR.','OOT screens only subsequent values outside the baseline mean ± 3 sample SD. A result may also be OOS. Use a representative, stable baseline.','Yield = 100 × output / input. Loss = input − output. Overall yield uses totals. Negative loss indicates apparent gain.'],['Trung bình cộng, độ lệch chuẩn mẫu (n − 1) và RSD (100 × SD / |trung bình|).','Hồi quy tuyến tính theo tháng cho một lô và một điều kiện. Hệ số góc là mức thay đổi mỗi tháng. Không ước tính hạn dùng.','Giới hạn cá thể = trung bình nền ± 3 × MR trung bình nền / 1,128. MR là độ chênh tuyệt đối của hai điểm liên tiếp. Giới hạn trên MR = 3,267 × MR trung bình nền.','Chỉ xét OOT ở các điểm sau giai đoạn nền, ngoài trung bình nền ± 3 SD mẫu. Một điểm có thể đồng thời là OOS. Chọn dữ liệu nền ổn định và đại diện.','Hiệu suất = 100 × đầu ra / đầu vào. Hao hụt = đầu vào − đầu ra. Hiệu suất chung tính theo tổng. Hao hụt âm thể hiện mức tăng biểu kiến.'])[i]}
function oosRule(){return t('OOS means strictly outside the entered limits. Blank limits are not evaluated.','OOS là kết quả nằm ngoài giới hạn đã nhập. Giới hạn bỏ trống không được đánh giá.')}
function methods(){modal(method(),'<p>'+oosRule()+'</p>'+names().map((s,i)=>'<p><b>'+s+'</b><br>'+rules(i)+'</p>').join('')+'<p>'+caution()+'</p>')}
function plot(el,a,s,example=false,mr=false){
 const mode=s.mode,rows=a.results,labels=rows.map(r=>mode===1?r.x:r.label),x=rows.map(r=>r.x),y=rows.map(r=>mr?r.delta:r.y),red='#dc8133',blue='#4683c7',teal='#008d80',gray='#687f90',lines=[],legend=[[teal,mr?'MR':mode===4?yieldText():result()]]
 function guide(c,label,...vs){vs=vs.filter(v=>v!=null);if(vs.length){legend.push([c,label,true]);vs.forEach(v=>lines.push([c,v]))}}
 if(mr){guide(blue,'MR̄',a.range);guide(red,'UCL',3.267*a.range)}
 else{if(mode===1)legend.push([blue,t('Linear fit','Hồi quy'),true]);else guide(blue,mode===2||mode===3?t('Baseline','Nền'):meanText(),mode===2||mode===3?a.mu:a.mean)
 guide(red,spec(),s.lo,s.hi);if(mode===2)guide('#845ac7','LCL / UCL',a.lower,a.upper);if(mode===3)guide('#845ac7','OOT ±3 SD',a.mu-3*a.sd,a.mu+3*a.sd)}
 legend.push([red,example?'OOS':signal()])
 el.innerHTML='<canvas class="chart"></canvas><div class="legend">'+legend.map(([c,l,d])=>`<span><i style="display:inline-block;${d?'width:19px;border-top:2px dashed '+c:'width:9px;height:9px;border-radius:50%;background:'+c}"></i>${l}</span>`).join('')+'</div>'
 const canvas=el.firstChild;canvas.legend=legend;let X,Y,W,H
 function draw(){
 W=Math.max(295,canvas.clientWidth);H=example?Math.min(242,Math.max(194,W*.41)):Math.min(340,Math.max(225,W*.4));canvas.width=W*3;canvas.height=H*3;canvas.style.height=H+'px'
 let ctx=canvas.getContext('2d');ctx.scale(3,3)
 const vals=[...y.filter(v=>v!=null),...lines.map(l=>l[1]),...(mode===1?a.fit:[]),...(mr?[0]:[])],min=Math.min(...vals),max=Math.max(...vals),pad=(max-min||1)*.12,bottom=example?96:min-pad,top=example?104:max+pad,B=H-34
 ctx.font='12px Arial';ctx.textAlign='right';ctx.textBaseline='middle';const fmt=v=>example?Math.round(v):num(v,Math.max(0,Math.min(8,Math.ceil(-Math.log10((top-bottom)/4))+1)))
 const L=Math.max(35,...[top,bottom].map(v=>ctx.measureText(fmt(v)).width+10)),R=W-19
 X=i=>L+(R-L)*(x[i]-x[0])/(x.at(-1)-x[0]);Y=v=>B-(v-bottom)*(B-15)/(top-bottom)
 function line(v,c,d=[]){ctx.beginPath();ctx.moveTo(L,Y(v));ctx.lineTo(R,Y(v));ctx.strokeStyle=c;ctx.lineWidth=1;ctx.setLineDash(d);ctx.stroke();ctx.setLineDash([])}
 for(let i=0;i<=4;i++){let v=bottom+i*(top-bottom)/4;line(v,'#e4ebed');ctx.fillStyle=gray;ctx.fillText(fmt(v),L-9,Y(v))}
 ctx.textAlign='center';let last=-100
 x.forEach((v,i)=>{if(i===x.length-1||X(i)-last>Math.max(42,(R-L)/7-2)&&R-X(i)>36){ctx.fillText(mode===1?String(v):String(i+1).padStart(2,'0'),X(i),H-15);last=X(i)}})
 lines.forEach(([c,v])=>line(v,c,[5,4]))
 function trace(data){ctx.beginPath();data.forEach((v,i)=>{if(v!=null)ctx.lineTo(X(i),Y(v))})}
 if(mode===1){trace(a.fit);ctx.strokeStyle=blue;ctx.lineWidth=1.7;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([])}
 let gradient=ctx.createLinearGradient(0,20,0,B);gradient.addColorStop(0,'#02b59d37');gradient.addColorStop(1,'#02b59d02')
 trace(y);ctx.lineTo(R,B);ctx.lineTo(X(mr?1:0),B);ctx.closePath();ctx.fillStyle=gradient;ctx.fill()
 trace(y);ctx.strokeStyle=teal;ctx.lineWidth=2.3;ctx.lineJoin='round';ctx.stroke()
 y.forEach((v,i)=>{if(v==null)return;let bad=mr?rows[i].move:rows[i].oos||rows[i].oot||rows[i].spc;if(!bad&&y.length>120)return;function dot(r,c){ctx.beginPath();ctx.arc(X(i),Y(v),r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()}if(bad)dot(10,'#ec8c2630');dot(bad?6:4,'white');dot(bad?4.6:3,bad?red:teal)})
 }
 draw();canvas.redraw=draw
 canvas.onpointermove=e=>{let i=x.reduce((j,v,k)=>Math.abs(X(k)-e.offsetX)<Math.abs(X(j)-e.offsetX)?k:j,0);if(y[i]==null)return;let tip=$('.tip')||document.body.appendChild(document.createElement('div'));tip.className='tip';tip.style.left=Math.max(4,Math.min(innerWidth-235,e.clientX+9))+'px';tip.style.top=Math.max(4,e.clientY-54)+'px';tip.textContent=(mode===1?months()+' ':'')+labels[i]+' · '+num(y[i],4)+' '+s.unit}
 canvas.onpointerleave=()=>$('.tip')?.remove()
}
window.onresize=()=>document.querySelectorAll('canvas').forEach(c=>c.redraw())
function start(i=0){m=i;modal(importText(),`<p>${privacy()}</p>${selectBox(t('Analysis module','Mô-đun phân tích'),'mode',names(),i,'start(+this.value)')}<p>${desc()[m]}</p><button class="btn primary full" onclick="$('#file').click()">${icon('file-up')}${t('Choose Excel file','Chọn tệp Excel')} (.xlsx)</button><p>${t('First row = headers. Use one series in time order with consistent units. Values only, up to 5 MB and 5,000 rows.','Dòng đầu là tiêu đề. Dùng một chuỗi theo thời gian, cùng đơn vị. Chỉ dùng giá trị, tối đa 5 MB và 5.000 dòng.')}</p><div class="error"></div><div class="spread"><button class="link" onclick="useDemo(m)">${icon('circle-play')}${t('Try demo','Thử dữ liệu mẫu')}</button><button class="link" onclick="downloadDemo(m)">${icon('download')}${t('Excel template','Mẫu Excel')}</button></div>`)}
function selectBox(label,id,opts,value,change=''){return `<label>${label}<select id="${id}" onchange="${change}">${opts.map((v,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`}
function input(label,id,v,type='number'){return `<label>${label}<input type="${type}" id="${id}" value="${esc(v??'')}" step="any" maxlength="50"></label>`}
async function downloadDemo(i){let wb=new ExcelJS.Workbook(),ws=wb.addWorksheet(keys[i]);ws.addRow(i===4?[batch(),t('Input','Đầu vào'),t('Output','Đầu ra')]:[i===1?months():batch(),result()]);demo(i).forEach(r=>ws.addRow(i===4?[r.label,r.a,r.b]:[i===1?r.x:r.label,r.y]));ws.columns.forEach(c=>c.width=20);ws.getRow(1).font={bold:true};const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));link.download='HT-TrendLab-'+keys[i]+'.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)}
$('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value='';let error=$('dialog .error');error.textContent=t('Reading…','Đang đọc…');try{if(f.size>5242880||!f.name.toLowerCase().endsWith('.xlsx'))throw Error();book=new ExcelJS.Workbook();await book.xlsx.load(await f.arrayBuffer());filename=f.name;mapping(0)}catch{error.textContent=t('Choose a readable, unencrypted .xlsx file under 5 MB.','Chọn tệp .xlsx đọc được, không mã hóa và dưới 5 MB.')}}
function bounds(lo,hi){return '<div class="grid">'+input(t('Lower limit','Giới hạn dưới'),'lo',lo)+input(t('Upper limit','Giới hạn trên'),'hi',hi)+'</div>'}
function baseline(n){return [2,3].includes(m)?input(t('Baseline · first N rows','N dòng đầu làm nền'),'n',n):''}
function mapping(index){
sheet=book.worksheets[index];headers=Array.from({length:Math.min(sheet.columnCount,150)},(_,i)=>sheet.getRow(1).getCell(i+1).text||'#'+(i+1))
let extra=m===4,inputs=selectBox(m===1?months():batch(),'label',headers,0)+selectBox(extra?t('Input','Đầu vào'):result(),'value',headers,1)+(extra?selectBox(t('Output','Đầu ra'),'out',headers,2):'')
modal(names()[m],selectBox(t('Worksheet','Trang tính'),'sheet',book.worksheets.map(w=>w.name),index,'mapping(+this.value)')+inputs+(extra?'':input(t('Result unit','Đơn vị'),'unit','','text'))+bounds(null,null)+baseline(Math.min(20,sheet.rowCount-(m===3?2:1)))+'<p>'+t('Limits use the displayed units. Excel percentage cells are converted to percentage points. Use the same units for all rows.','Giới hạn theo đơn vị hiển thị. Ô định dạng % được chuyển thành điểm phần trăm. Dùng cùng đơn vị cho tất cả các dòng.')+'</p><div class="error"></div><button class="btn primary full" onclick="loadRows()">'+t('Run analysis','Phân tích')+'</button>')}
function config(rows){
 const read=id=>{let el=$('#'+id);if(el.validity.badInput)throw Error(t('Invalid number','Số không hợp lệ'));return el.value===''?null:+el.value},lo=read('lo'),hi=read('hi'),n=$('#n')?read('n'):rows.length
 if(lo!=null&&hi!=null&&lo>=hi)throw Error(t('Lower limit must be below upper limit.','Giới hạn dưới phải nhỏ hơn giới hạn trên.'))
 if(m===3&&lo==null&&hi==null)throw Error(t('Enter at least one specification limit.','Nhập ít nhất một giới hạn tiêu chuẩn.'))
 if(!Number.isInteger(n)||n<2||n>rows.length-(m===3?1:0))throw Error(t('Invalid baseline size. Minimum 2. OOT requires a subsequent result.','Cỡ mẫu nền không hợp lệ. Tối thiểu 2. OOT cần thêm kết quả sau giai đoạn nền.'))
 if([2,3].includes(m)&&rows.slice(0,n).every(r=>r.y===rows[0].y))throw Error(t('Baseline has no variation. Choose another baseline.','Dữ liệu nền không biến thiên. Chọn lại giai đoạn nền.'))
 return {lo,hi,n,unit:m===4?'%':$('#unit').value.trim(),mode:m,rows}
}
function loadRows(){try{
 let cols=['label','value',...(m===4?['out']:[])].map(k=>+$('#'+k).value+1)
 if(new Set(cols).size!==cols.length||sheet.rowCount>5001||sheet.rowCount<3||!headers.length)throw Error(t('Select distinct columns and 2–5,000 data rows.','Chọn các cột khác nhau và 2–5.000 dòng dữ liệu.'))
 let rows=[],pct={}
 for(let i=2;i<=sheet.rowCount;i++){
 let cells=cols.map(c=>sheet.getRow(i).getCell(c)),fail=()=>{throw Error(t('Check row ','Kiểm tra dòng ')+i+t('. Require labels and finite numeric values without formulas, consistent formatting and increasing months. Input must be positive and output nonnegative.','. Cần nhãn và số không có công thức, cùng định dạng và tháng tăng dần. Đầu vào phải dương, đầu ra không âm.'))}
 function val(j){let c=cells[j],v=c.value,p=/%/.test(c.numFmt||'');if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1e50||pct[j]!=null&&pct[j]!==p||p&&(m===4||j===0))fail();pct[j]=p;return p?v*100:v}
 let label=cells[0].value instanceof Date?cells[0].value.toISOString().slice(0,10):cells[0].text.trim()
 if(label.length>120||!label||cells[0].formula||cells[0].value?.error)fail()
 let x=m===1?val(0):i-1,y=val(1),a,b
 if(x<0||rows.length&&x<=rows.at(-1).x)fail()
 if(m===4){a=y;b=val(2);if(a<=0||b<0)fail();y=100*b/a;if(!Number.isFinite(y))fail()}
 rows.push({x,label,y,a,b})
 }
 if(pct[1])$('#unit').value='%'
 state={...config(rows),source:filename+' · '+sheet.name+' · '+cols.map(c=>headers[c-1]).join(' / ')};dlg.close();render();window.scrollTo(0,0)
}catch(e){$('dialog .error').textContent=e.message}}
function update(){try{m=state.mode;state={...state,...config(state.rows)};workspace()}catch(e){$('#err').textContent=e.message}}
function status(r){return [r.oos?'OOS':'',r.oot?'OOT':'',r.spc?'I':'',r.move?'MR':''].filter(Boolean).join(' + ')||'—'}
function source(){return state.demo?demoTextShort()+' · '+names()[state.mode]:state.source}
function reportData(){
 const s=state,i=s.mode,a=analyze(s.rows,i,s.lo,s.hi,s.n),lim=s.lo!=null||s.hi!=null,stats=[[t('Results','Số kết quả'),s.rows.length],[meanText(),num(a.mean)],[t('Sample SD','SD mẫu'),num(a.sd,3)],['OOS',lim?a.oos:'—',a.oos]]
 if(i===0)stats[2]=['RSD',a.mean?num(100*a.sd/Math.abs(a.mean),3)+'%':'—']
 if(i===1)stats[2]=[t('Slope / mo','Hệ số / tháng'),num(a.slope,4)]
 if(i===2)stats.splice(1,2,['LCL',num(a.lower,3)],['UCL',num(a.upper,3)],[signal(),a.count,a.count])
 if(i===3)stats.splice(1,2,[t('Baseline SD','SD nền'),num(a.sd,3)],['OOT',a.oot,a.oot])
 if(i===4)stats.splice(1,2,[yieldText()+' (%)',num(a.overall)],[loss()+' (%)',num(100-a.overall)])
 const head=['#',i===1?months():batch(),...(i===4?t(['Input','Output','Loss','Loss %'],['Đầu vào','Đầu ra','Hao hụt','Hao hụt %']):[]),i===4?yieldText()+' %':result(),...(i===2?['MR']:[]),signal()]
 const table=a.results.map((r,j)=>[j+1,i===1?r.x:r.label,...(i===4?[r.a,r.b,num(r.a-r.b,4),num(100-r.y,4)]:[]),num(r.y,4),...(i===2?[num(r.delta,4)]:[]),status(r)])
 let note=spec()+': '+(s.lo??'—')+' / '+(s.hi??'—')+' '+s.unit
 if(i===2||i===3)note+=' · '+t('Baseline','Nền')+' 1–'+s.n+' · '+meanText()+' '+num(a.mu,4)+(i===3?' · OOT '+num(a.mu-3*a.sd,4)+' / '+num(a.mu+3*a.sd,4):' · MR UCL '+num(a.range*3.267,4))
 if(i===0)note+=' · SD '+num(a.sd,4)
 if(i===1)note+=' · '+t('Observed change','Thay đổi quan sát')+' '+num(s.rows.at(-1).y-s.rows[0].y,4)
 if(i===4)note+=' · '+loss()+' '+num(s.rows.reduce((v,r)=>v+r.a-r.b,0),4)
 return {a,stats,head,table,note}
}
function workspace(){m=state.mode;const {a,stats,head,table,note}=reportData()
 $('main').innerHTML=`<div class="work"><div class="wrap"><div class="spread"><h2>${names()[m]}</h2><div class="row"><button class="btn small" onclick="demos()">${demoText()}</button><button id="pdf" class="btn primary small" onclick="pdf()">${icon('file-down')}${t('Export PDF','Xuất PDF')}</button></div></div><div class="layout"><div class="panel"><h3>${t('Analysis settings','Thiết lập')}</h3><p class="summary">${esc(source())}</p>${bounds(state.lo,state.hi)}${baseline(state.n)}${m===4?'':input(t('Result unit','Đơn vị'),'unit',state.unit,'text')}<div id="err" class="error"></div><button class="btn primary full" onclick="update()">${t('Apply settings','Áp dụng')}</button><p class="summary">${rules(m)} ${oosRule()}</p><button class="link" onclick="start(state.mode)">${icon('file-up')}${t('Change data','Đổi dữ liệu')}</button></div><div class="panel"><div class="spread"><h3>${m===4?yieldText():m===2?t('Individuals','Cá thể'):result()} ${state.unit?'('+esc(state.unit)+')':''} · ${m===1?months():t('Row order','Thứ tự dòng')}</h3>${state.demo?'<span class="pill">'+demoTextShort()+'</span>':''}</div>${metrics(stats)}<div id="mainChart"></div>${m===2?'<br><h3>'+t('Moving range','Khoảng biến thiên trượt')+'</h3><div id="mr"></div>':''}<p class="summary">${esc(note)}</p><small>${caution()}</small></div></div><div class="panel"><div class="spread"><h3>${t('Observation details','Chi tiết kết quả')}</h3><label class="row"><input style="width:auto;margin:0" type="checkbox" onchange="filterRows(this.checked)">${signal()} (${a.count})</label></div><br><div class="scroll"><table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody></tbody></table></div><p id="empty" hidden>${t('No signals','Không có cảnh báo')}</p></div></div></div>`
 plot($('#mainChart'),a,state);if(m===2)plot($('#mr'),a,state,false,true)
 window.filterRows=only=>{let data=table.filter((_,i)=>!only||a.results[i].flag);$('#empty').hidden=!!data.length;$('tbody').innerHTML=data.map(row=>'<tr class="'+(row.at(-1)==='—'?'':'warn')+'">'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}
 filterRows(false);icons()
 document.querySelectorAll('.layout input').forEach(e=>e.oninput=()=>{$('#pdf').disabled=true;$('#err').textContent=t('Apply changes before export.','Áp dụng thay đổi trước khi xuất.')})
}
function pdf(){
 const {stats,head,table,note}=reportData(),i=state.mode,d=new jspdf.jsPDF({unit:'pt',format:'a4',compress:true}),ink='#102d40',green='#007e73',muted='#506979'
 fonts.forEach((f,j)=>{let name='R'+j+'.ttf';d.addFileToVFS(name,f);d.addFont(name,'R',j?'bold':'normal')})
 function txt(v,x,y,size=10,bold=false,c=ink,w=510){d.setFont('R',bold?'bold':'normal');d.setFontSize(size);d.setTextColor(c);let lines=d.splitTextToSize(String(v),w);d.text(lines,x,y);return y+lines.length*size*1.2}
 function rect(x,y,w,h,c){d.setFillColor(c);d.rect(x,y,w,h,'F')}
 function page(){rect(0,0,596,6,green);txt('HT TrendLab   /   V1.0',40,38,13,true,green);txt(new Date().toISOString().slice(0,16).replace('T',' ')+' UTC',438,38,10,false,muted);rect(40,790,515,1,'#dce6e9');txt(names()[i]+'   /   '+(state.demo?demoTextShort():t('Analysis report','Báo cáo phân tích')),40,812,10,true,green);txt(d.getNumberOfPages(),531,812)}
 page();txt(names()[i],40,78,24,true);let y=txt(source().slice(0,200),40,100,10,false,muted)+12
 rect(40,y,515,56,'#edf8f6');stats.forEach(([l,v],j)=>{let x=50+j*515/stats.length;txt(l,x,y+19,9,false,muted);txt(v,x,y+41,13,true,ink,100)});y+=76
 for(let c of document.querySelectorAll('canvas')){
 txt((c.parentElement.id==='mr'?'MR':i===4?yieldText():result())+' ('+(state.unit||'—')+')    /    '+(i===1?months():t('Row order','Thứ tự dòng')),40,y,10,true);y+=6
 const h=i===2?152:221;d.addImage(c.toDataURL(),'PNG',40,y,515,h);y+=h+12;let x=40;c.legend.forEach(([color,l])=>{rect(x,y-6,7,7,color);txt(l,x+12,y,9,false,muted);x+=d.getTextWidth(l)+26});y+=25}
 for(let v of [note,rules(i)+' '+oosRule(),caution()]){if(y>732){d.addPage();page();y=75}y=txt(v,40,y,10,false,muted)+8}
 if(y<678){
 y+=12;txt(signal()+'  ·  '+stats[0][1]+' '+t('observations','quan sát')+'  /  '+table.filter(row=>row.at(-1)!=='—').length+' '+t('flagged','cảnh báo'),40,y,12,true,green);y+=12
 for(const row of table.filter(row=>row.at(-1)!=='—').slice(0,4)){
 if(y>746)break
 rect(40,y,515,24,'#f2f7f8');txt('#'+row[0],48,y+16);txt((i===1?months()+' ':'')+String(row[1]).slice(0,20),100,y+16);txt(row[i===4?6:2],265,y+16);txt(row.at(-1),426,y+16,10,true,'#aa5118');y+=27
 }
 }
 let widths=i===4?[32,78,56,56,62,61,83,87]:i===2?[40,140,115,100,120]:[48,180,140,147]
 function heading(){d.addPage();page();txt(t('Observation details','Chi tiết kết quả'),40,75,18,true);y=96;rect(40,y,515,29,green);let x=40;head.forEach((s,j)=>{txt(s,x+4,y+18,9,true,'#ffffff',widths[j]-6);x+=widths[j]});y+=29}
 heading();table.forEach((row,k)=>{d.setFont('R','normal');d.setFontSize(9);let h=Math.max(...row.map((v,j)=>d.splitTextToSize(String(v).slice(0,120),widths[j]-8).length))*11+12;if(y+h>780)heading();if(k%2===0)rect(40,y,515,h,'#f2f7f8');let x=40;row.forEach((v,j)=>{txt(String(v).length>120?String(v).slice(0,117)+'...':v,x+4,y+15,9,false,row.at(-1)==='—'?ink:'#aa5118',widths[j]-8);x+=widths[j]});y+=h})
 d.save('HT-TrendLab-'+keys[i]+'-'+new Date().toISOString().slice(0,10)+'.pdf')
}
dlg.onclose=()=>{book=null;sheet=null;m=state?.mode??0}
const initial=keys.indexOf(params.get('demo'));if(initial>=0)useDemo(initial);else render()
