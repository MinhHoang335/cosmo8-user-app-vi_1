/* v1.1.1 — Tuỳ chọn xuất hoá đơn VAT (dùng chung cho đặt nước & mỹ phẩm).
   Bắt buộc: Mã số thuế + Email nhận hoá đơn. Tên đơn vị / địa chỉ: không bắt buộc.
   Thông tin được nhớ để lần sau tự điền (công tắc mặc định TẮT mỗi đơn). */
(function () {
  var KEY = 'cosmo8-vat-profile-v1';
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TAX_RE = /^\d{10}(-\d{3})?$/;
  var MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function checkTax(v) {
    v = String(v || '').trim();
    if (!v) return 'Vui lòng nhập mã số thuế.';
    if (!TAX_RE.test(v)) return 'Mã số thuế gồm 10 chữ số, hoặc 10 số kèm 3 số chi nhánh (VD: 0312345678-001).';
    return '';
  }
  function checkMail(v) {
    v = String(v || '').trim();
    if (!v) return 'Vui lòng nhập email nhận hoá đơn.';
    if (!MAIL_RE.test(v)) return 'Email chưa đúng định dạng.';
    return '';
  }

  function mount(el) {
    if (!el) return null;
    var p = read();
    var data = { on: false, type: p.type || 'company', taxCode: p.taxCode || '', email: p.email || '', name: p.name || '', address: p.address || '' };
    var touched = {};
    el.classList.add('co-section', 'vat-section');
    /* v2.5.0 — Figma 53:35572 "Xuất hoá đơn VAT (sheet, dùng chung cho mọi checkout)": bật công tắc → mở sheet nhập thông tin; trang chỉ hiện tóm tắt + Sửa.
       Bắt buộc theo SRS BR-PAY-11: Mã số thuế (10 số hoặc 10-3) và Email; tên/địa chỉ không bắt buộc. */
    el.innerHTML =
      '<label class="vat-toggle"><span><strong>Xuất hoá đơn VAT</strong><small class="vat-sum" id="vatSum"></small></span><button type="button" class="vat-edit" id="vatEdit" hidden>Sửa</button><input type="checkbox" class="shop-switch" id="vatOn"></label>';
    var dev = el.closest('.device') || document.body;
    var bd = document.createElement('div'); bd.className = 'sheet-backdrop'; bd.id = 'vatBackdrop'; dev.appendChild(bd);
    var sh = document.createElement('section'); sh.className = 'sheet co-sheet c8-vat-sheet'; sh.id = 'vatSheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-hidden', 'true'); sh.setAttribute('aria-labelledby', 'vatSheetTitle'); sh.setAttribute('inert', '');
    sh.innerHTML = '<div class="sheet-handle"></div><div class="sheet-header"><div><div class="sheet-title" id="vatSheetTitle">Xuất hoá đơn VAT</div><p class="c8-vat-sub">Hoá đơn điện tử gửi qua email sau khi đơn hoàn thành</p></div><button class="sheet-close" type="button" id="vatClose" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
      '<div class="sheet-body"><div class="vat-form" id="vatForm">' +
        '<div class="co-chip-row vat-type"><button type="button" class="chip" data-vat-type="company">Công ty / tổ chức</button><button type="button" class="chip" data-vat-type="personal">Cá nhân / hộ kinh doanh</button></div>' +
        '<label class="vat-field"><span>Mã số thuế <b>*</b></span><input class="field-input" id="vatTax" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="VD: 0312345678"><em class="vat-err" id="vatTaxErr"></em></label>' +
        '<label class="vat-field"><span id="vatNameLabel">Tên công ty / tổ chức</span><input class="field-input" id="vatName" autocomplete="organization" placeholder="VD: Công ty TNHH ABC"></label>' +
        '<label class="vat-field"><span>Địa chỉ xuất hoá đơn</span><input class="field-input" id="vatAddr" autocomplete="street-address" placeholder="VD: 72 Lê Thánh Tôn, Phường Sài Gòn, TP.HCM"></label>' +
        '<label class="vat-field"><span>Email nhận hoá đơn <b>*</b></span><input class="field-input" id="vatMail" type="email" inputmode="email" autocomplete="email" placeholder="ketoan@congty.vn"><em class="vat-err" id="vatMailErr"></em></label>' +
      '</div></div><div class="sheet-footer"><button class="btn btn-lg btn-primary btn-block" type="button" id="vatSave">Lưu thông tin hoá đơn</button></div>';
    dev.appendChild(sh);
    var saved = false;
    function openSheet() { sh.classList.add('is-open'); sh.setAttribute('aria-hidden', 'false'); sh.removeAttribute('inert'); bd.classList.add('is-open'); }
    function closeSheet() { sh.classList.remove('is-open'); sh.setAttribute('aria-hidden', 'true'); sh.setAttribute('inert', ''); bd.classList.remove('is-open'); if (!saved) { data.on = false; paint(); } }
    var $ = function (id) { return document.getElementById(id); };
    var on = $('vatOn'), form = $('vatForm');
    $('vatClose').addEventListener('click', closeSheet); bd.addEventListener('click', closeSheet);
    $('vatEdit').addEventListener('click', function (e) { e.preventDefault(); saved = true; openSheet(); });
    $('vatSave').addEventListener('click', function () {
      touched.tax = touched.mail = true; paint();
      if (checkTax(data.taxCode) || checkMail(data.email)) return;
      saved = true; data.on = true; closeSheet(); paint();
    });
    $('vatTax').value = data.taxCode; $('vatMail').value = data.email; $('vatName').value = data.name; $('vatAddr').value = data.address;

    function paint() {
      on.checked = data.on;
      $('vatSum').textContent = data.on && saved ? 'MST ' + data.taxCode + ' · ' + data.email : '';
      $('vatEdit').hidden = !(data.on && saved);
      el.classList.toggle('is-on', data.on);
      Array.prototype.forEach.call(sh.querySelectorAll('[data-vat-type]'), function (b) { b.classList.toggle('active', b.getAttribute('data-vat-type') === data.type); });
      $('vatNameLabel').textContent = data.type === 'company' ? 'Tên công ty / tổ chức' : 'Họ tên / tên hộ kinh doanh';
      var te = touched.tax ? checkTax(data.taxCode) : '', me = touched.mail ? checkMail(data.email) : '';
      $('vatTaxErr').textContent = te; $('vatTax').classList.toggle('is-invalid', !!te);
      $('vatMailErr').textContent = me; $('vatMail').classList.toggle('is-invalid', !!me);
    }
    function persist() { write({ type: data.type, taxCode: data.taxCode, email: data.email, name: data.name, address: data.address }); }
    on.addEventListener('change', function () { data.on = on.checked; if (data.on) { saved = false; openSheet(); } paint(); });
    sh.addEventListener('click', function (e) { var b = e.target.closest('[data-vat-type]'); if (b) { data.type = b.getAttribute('data-vat-type'); persist(); paint(); } });
    [['vatTax', 'taxCode', 'tax'], ['vatMail', 'email', 'mail'], ['vatName', 'name'], ['vatAddr', 'address']].forEach(function (f) {
      var inp = $(f[0]);
      inp.addEventListener('input', function () { data[f[1]] = inp.value.trim(); persist(); if (f[2] && touched[f[2]]) paint(); });
      inp.addEventListener('blur', function () { if (f[2]) { touched[f[2]] = true; paint(); } });
    });
    paint();

    return {
      /* Gọi trước khi đặt hàng. Trả về { ok, value } — value null khi khách không lấy hoá đơn. */
      validate: function () {
        if (!data.on) return { ok: true, value: null };
        touched.tax = touched.mail = true; paint();
        var err = checkTax(data.taxCode) || checkMail(data.email);
        if (err) {
          openSheet();
          return { ok: false, message: 'Hoá đơn VAT: ' + err };
        }
        return { ok: true, value: { type: data.type, taxCode: data.taxCode, email: data.email, name: data.name, address: data.address } };
      }
    };
  }

  /* Khối hiển thị trong trang chi tiết đơn. */
  function summaryHtml(v) {
    if (!v) return '';
    return '<div class="vat-summary"><strong>Hoá đơn VAT</strong><div><span>Mã số thuế</span><b>' + esc(v.taxCode) + '</b></div>' +
      (v.name ? '<div><span>Đơn vị</span><b>' + esc(v.name) + '</b></div>' : '') +
      '<div><span>Gửi tới</span><b>' + esc(v.email) + '</b></div></div>';
  }

  window.vatInvoice = { mount: mount, summaryHtml: summaryHtml, checkTax: checkTax, checkMail: checkMail };
})();
