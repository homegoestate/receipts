// Staff-only route. URL fields describe the public property and the requested appointment.
// Receipt identity, payer, firm, payment method and verified cash come from the staff workflow.
window.mountStaffConsult = function (system) {
  'use strict';
  const kinds = {door:'門牌詢問',adjacent:'相鄰樓層成交',repeat:'同戶歷次成交',unit:'同層不同戶成交'};
  const advisors = {'yi-cheng':'楊翊晟 地政士','ming-zong':'楊明宗 地政士',team:'由專業團隊安排'};
  const services = {sale:'買賣過戶',tax:'稅務規劃',loan:'貸款規劃',inheritance:'繼承贈與',land:'土地整合',document:'文件審閱'};
  const periods = {am:'上午',pm:'下午',evening:'晚上',flex:'時間彈性，請專人協調'};
  const validDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s+'T00:00:00Z')) &&
    new Date(s+'T00:00:00Z').toISOString().slice(0,10) === s;
  const validTime = s => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  function read() {
    if (location.hash.length > 4096) return null;
    const params = new URLSearchParams(location.hash.slice(1));
    const valid = {
      staffConsult:v=>uuid.test(v),kind:v=>Object.hasOwn(kinds,v),
      address:v=>/^[\p{Script=Han}]{1,4}區[\p{Script=Han}A-Za-z0-9０-９ 之－-]{1,78}$/u.test(v),
      floors:v=>v.split(',').length === 2 && v.split(',').every(f=>/^(?:地下 *)?\d{1,3} *樓(?:之[\dA-Za-z]{1,8})?$/.test(f)),
      day:validDay,time:validTime,end:validTime,period:v=>Object.hasOwn(periods,v),
      service:v=>Object.hasOwn(services,v),advisor:v=>Object.hasOwn(advisors,v),
      a:v=>/^[A-Z0-9]{12,36}$/.test(v),b:v=>/^[A-Z0-9]{12,36}$/.test(v),aDate:validDay,bDate:validDay
    };
    const data = {};
    for (const [key,value] of params) {
      if (!Object.hasOwn(valid,key) || Object.hasOwn(data,key) || /[\r\n\u2028\u2029]/.test(value) || !valid[key](value)) return null;
      data[key] = value;
    }
    if (!data.staffConsult || (data.time && !data.day) || (data.end && (!data.time || data.end <= data.time))) return null;
    if ((data.a || data.b) && (!data.a || !data.b || data.a === data.b)) return null;
    return data;
  }
  const source = read(), rid = source?.staffConsult.toLowerCase(), id = 'MAP-'+rid;
  const hub = document.createElement('main');
  hub.id = 'staffConsultHub';
  hub.innerHTML = '<article><h1>地圖諮詢受理</h1><p id="scGate" role="status">正在確認員工登入。</p><button id="scLogin" hidden>員工登入</button><div id="scWork" hidden><h2 id="scAddress"></h2><p id="scSummary"></p><small id="scRid"></small><nav><button id="scBooking">排預約</button><button id="scReceipt">開收據</button></nav>'
    +'<section id="scCalendar" hidden><h2>確認預約時段</h2><label>日期<input type="date" id="scDay"></label><div class="scRow"><label>開始<input type="time" id="scTime"></label><label>結束<input type="time" id="scEnd"></label></div><p>台灣時間。先查詢這筆既有行程，改期請編輯原行程。新增預約時，請核對收款與顧問時段，在 Google 草稿選「楊總｜付費諮詢（已收款）」或「宏國地政」，再按「儲存」。</p><a id="scEvent" target="_blank" rel="noopener noreferrer">開啟行事曆草稿</a><a id="scSearch" target="_blank" rel="noopener noreferrer">查詢這筆既有行程</a></section>'
    +'<section id="scForm" hidden><h2>本筆諮詢收據</h2><form id="scFields"><label>收據抬頭<input id="scPayer" maxlength="100" autocomplete="off" placeholder="請依客戶確認的姓名或公司抬頭填寫" required></label><label>本次實收諮詢費（元）<input id="scCash" inputmode="numeric" pattern="[1-9][0-9]*" maxlength="11" autocomplete="off" placeholder="填已入帳金額"></label><div class="scRow"><label>開立事務所<select id="scFirm"><option value="yicheng">易丞地政士事務所</option><option value="hongguo">宏國地政士事務所</option></select></label><label>收款方式<select id="scPay"><option>匯款</option><option>現金</option><option>票據</option><option>其他</option></select></label></div><label>抬頭類型<select id="scType"><option value="individual">個人</option><option value="company">公司</option></select></label><label id="scTaxField" hidden>公司統一編號<input id="scTax" inputmode="numeric" maxlength="8" autocomplete="off"></label><button id="scIssue" type="submit">確認實收並開立</button><button id="scSave" type="button">先存草稿</button></form><button id="scPrint" hidden>列印這張收據／存成 PDF</button></section><p id="scNotice" role="status" aria-live="polite"></p></div></article>';
  const style = document.createElement('style');
  style.textContent = '#staffConsultHub{position:fixed;inset:0;overflow:auto;background:#f0f5f4;color:#173b41;font:16px/1.6 system-ui,sans-serif;padding:clamp(10px,4vw,40px);z-index:100}#staffConsultHub article{width:min(100%,38rem);margin:auto;background:white;padding:clamp(16px,4vw,32px);border:1px solid #ccdcd8;border-radius:12px}#staffConsultHub h1{font-size:1.5rem;font-weight:750}#staffConsultHub h2{font-size:1.1rem;font-weight:700;margin:12px 0 4px}#staffConsultHub p{margin:8px 0;white-space:pre-line}#staffConsultHub small{overflow-wrap:anywhere}#staffConsultHub nav,#staffConsultHub .scRow{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#staffConsultHub label{display:block;margin:6px 0;flex:1;min-width:0}#staffConsultHub input,#staffConsultHub select{width:100%;display:block;font:inherit;border:1px solid #95aba7;border-radius:5px;padding:7px;background:white;color:#173b41}#staffConsultHub button,#staffConsultHub a{display:inline-block;border-radius:6px;background:#145c56;color:white;padding:8px 12px;font:inherit;margin:4px 4px 4px 0;text-decoration:none;cursor:pointer}#staffConsultHub button:disabled,#staffConsultHub a:not([href]){opacity:.5;cursor:default}#staffConsultHub [hidden]{display:none!important}#staffConsultHub section{border-top:1px solid #cfdbd8;margin-top:12px}#scNotice{font-weight:600}';
  document.head.append(style);
  document.body.append(hub);
  const el = k => document.getElementById('sc'+k);
  const note = s => el('Notice').textContent = s;
  let owner, busy = false, loaded = null, printable = null;
  window.addEventListener('hashchange', () => location.reload());
  if (!source) {el('Gate').textContent = '連結格式不完整，請從本筆官方 LINE 訊息重新開啟。';return;}
  const address = source.address || '', service = services[source.service] || '地圖諮詢';
  const subject = service === '地圖諮詢' ? service : service+'諮詢';
  const floors = (source.floors || '').split(',');
  const summary = [kinds[source.kind],services[source.service],advisors[source.advisor]].filter(Boolean);
  if (source.floors) [0,1].forEach(i=>summary.push([i ? source.bDate : source.aDate,floors[i],i ? source.b : source.a].filter(Boolean).join('　')));
  const pref = [source.day,source.time && (source.time+(source.end?'–'+source.end:'')),periods[source.period]].filter(Boolean).join(' ');
  if (pref) summary.push('希望時段　'+pref);
  async function enter(interactive) {
    el('Login').disabled = true;
    try {
      if (interactive) await system.login();
      else if (!await system.silentCheck()) throw Error('限已啟用的同仁使用，請登入員工帳號。');
      owner = await system.authorize();
      system.observe(uid => {
        if (uid !== owner) {el('Work').replaceChildren();document.documentElement.classList.remove('staff-consult-print');location.reload();}
      });
      el('Gate').hidden = true; el('Login').hidden = true;
      el('Address').textContent = address || '本筆地圖詢問';
      el('Summary').textContent = summary.join('\n');
      el('Rid').textContent = 'HG-ID '+rid;
      el('Day').value = source.day || '';el('Time').value = source.time || '';el('End').value = source.end || '';
      el('Search').href = 'https://calendar.google.com/calendar/u/0/r/search?q='+encodeURIComponent('HG-ID '+rid);
      el('Work').hidden = false;
    } catch (e) {el('Gate').textContent=e.message;el('Login').hidden=false;}
    finally {el('Login').disabled = false;}
  }
  function calendar() {
    const day=el('Day').value,start=el('Time').value,end=el('End').value;
    const ok = validDay(day) && validTime(start) && validTime(end) && end > start;
    const event=el('Event');
    if (!ok) {event.removeAttribute('href');return;}
    const stamp = t=>new Date(day+'T'+t+':00+08:00').toISOString().replace(/[-:]/g,'').replace('.000','');
    const u = new URL('https://calendar.google.com/calendar/render');
    u.search = new URLSearchParams({action:'TEMPLATE',text:'【正式付費諮詢】'+subject,details:['HG-ID '+rid,address,...summary].filter(Boolean).join('\n'),
      dates:stamp(start)+'/'+stamp(end),ctz:'Asia/Taipei'}).toString();
    event.href=u.href;
  }
  el('Booking').onclick=()=>{el('Calendar').hidden=false;el('Form').hidden=true;note('');calendar();};
  for (const name of ['Day','Time','End']) el(name).oninput=calendar;
  el('Event').onclick=e=>{if(!el('Event').hasAttribute('href')){e.preventDefault();note('請選擇日期、開始與結束時間。');}};
  el('Login').onclick=()=>enter(true);
  function own(d) {
    const b=d?.extra?.mapConsultDraft;
    return b?.rid===rid && b.receiptId===id && b.staffUid===owner && b.firm===d.firm && b.client===d.client && !b.caseId && !d.extra.caseId && !d.extra.test;
  }
  async function lookup() {
    if (await system.authorize() !== owner) throw Error('登入身分已變更，請重開連結。');
    const filters='(receipt_id.eq.'+id+',data->extra->mapConsultDraft->>rid.eq.'+rid+',data->mapConsultSettlement->>rid.eq.'+rid+')';
    const hits=await system.api('case_receipts?'+new URLSearchParams({or:filters,select:'receipt_id,status,version,latest_version',limit:'2'}));
    if (!Array.isArray(hits)) throw Error('無法確認本筆收據，請稍後重試。');
    if (hits.length>1 || hits.some(r=>r.receipt_id!==id)) throw Error('本筆詢問已有其他收據紀錄，請由原承辦核對。');
    const row=hits[0];
    if (row && row.status!=='draft') return {closed:true,status:row.status};
    let cloud=null;
    if (row) {
      const params=new URLSearchParams({receipt_id:'eq.'+id,'data->extra->mapConsultDraft->>staffUid':'eq.'+owner,status:'eq.draft',version:'eq.'+row.version,select:'receipt_id,version,status,latest_version,data,test'});
      const rows=await system.api('case_receipts?'+params);
      cloud=rows?.[0];
      if (!cloud || cloud.test || cloud.latest_version!==0 || !own(cloud.data)) throw Error('這筆草稿正由其他同仁處理，或資料已變更。請核對原承辦。');
    }
    const revisions=system.revisions(id), rev=revisions[0], local=system.localDraft(id);
    if (revisions.length>1 || (rev && (!own(rev.snapshot) || rev.data.test || rev.data.id!==id || rev.data.version!==1)) ||
        (local && (!own(local) || local._status==='archived'))) throw Error('這台裝置已有不同的本機紀錄，請由原承辦核對。');
    if (cloud && rev && (cloud.data.client!==rev.snapshot.client || cloud.data.firm!==rev.snapshot.firm)) throw Error('雲端草稿與本機版本不一致，請由原承辦核對。');
    return {row:cloud,rev,snapshot:rev?.snapshot || cloud?.data || local || null};
  }
  function completed(status) {
    el('Fields').hidden=true;
    note(status==='final'?'這筆詢問已有定稿收據。':'這筆詢問已有作廢或封存紀錄，請由原承辦核對。');
  }
  async function originalRevision() {
    const local=system.revisions(id).filter(r=>own(r.snapshot) && !r.data.test && r.data.id===id);
    if (!local.length) return null;
    const params=new URLSearchParams({receipt_id:'eq.'+id,'data->extra->mapConsultDraft->>staffUid':'eq.'+owner,
      status:'eq.final',select:'status,test,latest_version,revisions,data'});
    const rows=await system.api('case_receipts?'+params), row=rows?.[0], paid=row?.data?.mapConsultSettlement;
    if (!row || row.test || !own(row.data) || paid?.rid!==rid || paid.receiptVersion!==row.latest_version) return null;
    return local.find(r=>r.data.version===row.latest_version && r.data.received===paid.verifiedAmountTwd &&
      row.revisions?.some(v=>v.version===r.data.version && v.digest===r.data.digest)) || null;
  }
  function typeField() {el('TaxField').hidden=el('Type').value!=='company';}
  el('Type').onchange=typeField;
  async function openReceipt() {
    if (busy) return;
    busy=true;el('Calendar').hidden=true;el('Form').hidden=false;el('Fields').hidden=true;note('確認本筆雲端收據中…');
    try {
      loaded=await lookup();
      if (loaded.closed) {
        completed(loaded.status);
        printable=loaded.status==='final'?await originalRevision():null;el('Print').hidden=!printable;
        return;
      }
      const d=loaded.snapshot;
      if (d) {
        el('Firm').value=d.firm;el('Payer').value=d.client;el('Cash').value=Number(d.extra.received)>0?d.extra.received:'';
        el('Type').value=d.clientType;el('Tax').value=d.clientId || '';el('Pay').value=d.extra.payment;
        el('Firm').disabled=!!loaded.row || !!loaded.rev;el('Payer').readOnly=!!loaded.row || !!loaded.rev;
      }
      if (loaded.rev) for (const k of ['Cash','Pay','Tax','Type','Save']) el(k).disabled=true;
      el('Fields').hidden=false;typeField();
      note(loaded.rev?'這台裝置已定稿，請確認後重試同步同一版收據。':d?'已帶回本筆草稿。':'');
    } catch (e) {note(e.message);} finally {busy=false;}
  }
  el('Receipt').onclick=openReceipt;
  function snapshot(amount) {
    const type=el('Type').value, tax=type==='company'?el('Tax').value.trim():'';
    if (type==='company' && !/^\d{8}$/.test(tax)) throw Error('請核對公司統一編號（8 碼）。');
    const client=el('Payer').value.trim();
    if (!client) throw Error('請填寫收據抬頭。');
    return {firm:el('Firm').value,clientType:type,client,clientId:tax,date:loaded?.snapshot?.date || new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(new Date()),
      target:loaded?.snapshot?.target ?? [address,source.floors && floors.join('、')].filter(Boolean).join('　'),
      notes:loaded?.snapshot?.notes ?? [advisors[source.advisor],kinds[source.kind]].filter(Boolean).join('｜'),
      serviceItems:[{name:loaded?.snapshot?.serviceItems?.[0]?.name || subject,price:amount}],taxItems:[],
      discountAmount:0,adjustAmount:0,prepayAmount:0,
      extra:{side:'other',test:false,payment:el('Pay').value,received:String(amount),operator:document.getElementById('freeOperator').value}};
  }
  async function submit(draft) {
    if (busy || el('Fields').hidden) return;
    const cash=el('Cash').value.trim(), amount=Number(cash);
    if (!((draft && cash==='') || (/^[1-9]\d*$/.test(cash) && Number.isSafeInteger(amount) && amount<=1e10))) {
      note('請填已核對的正整數實收金額。');el('Cash').focus();return;
    }
    let d;
    try {d=loaded.rev?.snapshot || snapshot(amount);} catch(e){note(e.message);return;}
    busy=true;el('Issue').disabled=true;el('Save').disabled=true;note('正在核對本筆收據。');
    try {
      const next=await lookup();
      if (next.closed) return completed(next.status);
      if (next.row?.version!==loaded.row?.version || next.rev?.data.digest!==loaded.rev?.data.digest) throw Error('本筆草稿已變更，請重新按「開收據」核對。');
      if (draft && next.rev) throw Error('本機已有定稿，請重試同步同一版。');
      if (next.row && (d.client!==next.row.data.client || d.firm!==next.row.data.firm)) throw Error('草稿抬頭或事務所已變更，請重開本筆。');
      const result=await system.issue({id,rid,uid:owner,snapshot:d,row:next.row,localRevision:next.rev,draft});
      // Verify the persisted version/owner/cash. A response lost after commit is safe to retry.
      const params=new URLSearchParams({receipt_id:'eq.'+id,'data->extra->mapConsultDraft->>staffUid':'eq.'+owner,
        select:'receipt_id,version,status,latest_version,test,data,revisions'});
      const rows=await system.api('case_receipts?'+params), stored=rows?.[0];
      if (!stored || stored.test || !own(stored.data)) throw Error(result || '尚未確認雲端存檔，請重開本筆重試。');
      if (draft) {
        if (stored.status!=='draft' || stored.data.client!==d.client || Number(stored.data.extra.received)!==amount || stored.version===(next.row?.version || 0))
          throw Error('雲端草稿已變更，請重開本筆核對。');
        loaded={row:stored,snapshot:stored.data};el('Payer').readOnly=true;el('Firm').disabled=true;note('本筆草稿已儲存。');return;
      }
      const paid=stored.data.mapConsultSettlement, rev=system.revisions(id).find(r=>r.data.version===stored.latest_version);
      if (stored.status!=='final' || paid?.rid!==rid || paid.verifiedAmountTwd!==Number(d.extra.received) ||
          paid.receiptVersion!==stored.latest_version || !rev || !stored.revisions?.some(r=>r.version===rev.data.version && r.digest===rev.data.digest))
        throw Error('尚未確認本次實收已定稿，請重開本筆核對。');
      printable=rev;el('Fields').hidden=true;el('Print').hidden=false;
      note('已開立並同步本筆收據，實收 '+paid.verifiedAmountTwd.toLocaleString()+' 元。');
    } catch (e) {note(e.message);el('Fields').hidden=true;} finally {busy=false;el('Issue').disabled=false;el('Save').disabled=!!loaded?.rev;}
  }
  el('Fields').onsubmit=e=>{e.preventDefault();submit(false);};
  el('Save').onclick=()=>submit(true);
  el('Print').onclick=async()=>{try{
    if(await system.authorize()!==owner) throw Error('請由原承辦開啟。');
    printable=await originalRevision();
    if(!printable) throw Error('雲端與原始定稿版本未能核對，請重開本筆收據。');
    await system.print(printable);
  }catch(e){note(e.message);}};
  enter(false);
};
