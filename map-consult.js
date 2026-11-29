// The fragment supplies only an inquiry ID. Settlement requires a signed-in staff member,
// an explicit confirmation for this draft and the normal successful cloud finalization.
window.createMapConsult = function (box, context) {
  'use strict';
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const parse = s => { const v = String(s || '').trim().replace(/^HG-ID[ \t]+/i, ''); return uuid.test(v) ? v.toLowerCase() : ''; };
  const fromHash = /^#mapConsult=([0-9a-f-]+)$/i.exec(location.hash);
  const hint = fromHash && parse(fromHash[1]);
  const panel = document.createElement('details');
  panel.hidden = true;
  panel.open = Boolean(hint);
  panel.innerHTML = `<summary>地圖付費諮詢</summary><div class="mc-fields">
    <label>詢問編號<input data-mc="rid" type="text" maxlength="48" placeholder="貼上 LINE 的 HG-ID 編號" autocomplete="off" spellcheck="false"></label>
    <a data-mc="calendar" target="_blank" rel="noopener noreferrer" hidden>帶此編號到 Google 行事曆草稿</a>
    <small data-mc="calendarNote" hidden>請選「楊總｜付費諮詢（已收款）」或「宏國地政」正式行事曆，核對收款、日期與時段後儲存。</small>
    <button type="button" data-mc="bind">將編號連結到目前收據草稿</button>
    <div data-mc="verification" hidden><label>本張已實收的諮詢費（元）<input data-mc="amount" inputmode="numeric" maxlength="11" autocomplete="off" placeholder="部分收款只填本次實收"></label>
    <label><input data-mc="check" type="checkbox"> 已核對本筆諮詢款實收</label>
    <small>填折扣後的實收諮詢費。其他服務、代繳規費及尚未入帳的款項請扣除；定稿並同步成功才列計。</small></div>
    <span data-mc="notice" role="status"></span></div>`;
  box.appendChild(panel);
  const field = k => panel.querySelector('[data-mc="' + k + '"]');
  const rid = field('rid'), amount = field('amount'), check = field('check'), notice = field('notice');
  rid.value = hint || '';
  let bound = null, pending = null;
  function identity(c, b) {
    return !!b && b.receiptId === c.receiptId && b.firm === c.firm && b.client === c.client && b.caseId === c.caseId;
  }
  function resetCheck() { pending = null; check.checked = false; }
  function render() {
    const c = context(), code = parse(rid.value), selected = identity(c, bound) && code === bound.rid;
    panel.hidden = !c.signedIn;
    const cal = field('calendar');
    cal.hidden = !code; field('calendarNote').hidden = !code;
    if (c.signedIn && code) {
      const u = new URL('https://calendar.google.com/calendar/render');
      u.search = new URLSearchParams({action:'TEMPLATE',text:'【正式付費諮詢】地圖諮詢',details:'HG-ID ' + code}).toString();
      cal.href = u.href;
    } else cal.removeAttribute('href');
    field('bind').disabled = !c.signedIn || !code || !c.client || c.locked || c.test || selected;
    field('verification').hidden = !selected || c.test || (c.locked && !pending);
  }
  function bind() {
    const c = context(), code = parse(rid.value);
    if (!c.signedIn || !c.client || !code || c.locked || c.test) return;
    bound = {rid:code, receiptId:c.receiptId, firm:c.firm, client:c.client, caseId:c.caseId};
    amount.value = ''; resetCheck(); notice.textContent = '已連結目前草稿，請核對此筆諮詢收款。'; render();
  }
  function verified() {
    const c = context();
    if (!check.checked) return null;
    const n = Number(amount.value);
    if (!c.signedIn || c.test || !identity(c, bound) || bound.rid !== parse(rid.value) ||
        !/^[1-9]\d*$/.test(amount.value) || !Number.isSafeInteger(n) || n > c.received ||
        (c.locked && !pending)) throw Error('請核對目前草稿及實收諮詢金額，金額須為正整數且不得高於本張代辦費。');
    return { ...bound, verifiedAmountTwd:n };
  }
  field('bind').onclick = bind;
  rid.oninput = () => { bound = null; amount.value = ''; resetCheck(); notice.textContent = ''; render(); };
  amount.oninput = () => { resetCheck(); notice.textContent = ''; };
  check.onchange = () => {
    try { pending = verified(); notice.textContent = pending ? '已核實，請依原流程定稿。' : ''; }
    catch (e) { resetCheck(); notice.textContent = e.message; }
  };
  function clearChanged(e) {
    if (panel.contains(e.target) || !e.target.closest('#fileNamePanel,#freeFormArea,.overflow-y-auto')) return;
    const c = context();
    if (bound && !identity(c,bound)) { bound = null; amount.value = ''; }
    if (pending || check.checked) { resetCheck(); notice.textContent = '收據內容已變更，請重新核對實收。'; }
    render();
  }
  document.addEventListener('input', clearChanged);
  document.addEventListener('change', clearChanged);
  return {
    render,
    capture: verified,
    extra() {
      const c = context();
      return c.signedIn && !c.test && identity(c,bound) ? {mapConsultDraft:bound} : {};
    },
    restore(d) {
      const b = d && d.mapConsultDraft;
      bound = b && b.rid === parse(b.rid) && identity(context(),b) ? b : null;
      rid.value = bound ? bound.rid : ''; amount.value = ''; resetCheck(); notice.textContent = '';
      if (bound) panel.open = true;
      render();
    },
    synced(id, proof) {
      if (!proof || context().receiptId !== id) return;
      resetCheck(); notice.textContent = '雲端已保存本張核實諮詢實收 ' + proof.verifiedAmountTwd.toLocaleString() + ' 元。'; render();
    }
  };
};
