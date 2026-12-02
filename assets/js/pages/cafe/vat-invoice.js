/* v1.1.1 — Tùy chọn xuất hóa đơn VAT (dùng chung cho đặt nước & mỹ phẩm).
   Bắt buộc: Mã số thuế + Email nhận hóa đơn. Tên đơn vị / địa chỉ: không bắt buộc.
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
    if (!v) return 'Vui lòng nhập email nhận hóa đơn.';
    if (!MAIL_RE.test(v)) return 'Email chưa đúng định dạng.';
    return '';
  }

  function mount(el) {
    if (!el) return null;
    var p = read();
    var data = { on: false, type: p.type || 'company', taxCode: p.taxCode || '', email: p.email || '', name: p.name || '', address: p.address || '' };
    var touched = {};
    el.classList.add('co-section', 'vat-section');
    el.innerHTML =
      '<label class="vat-toggle"><span><strong>Xuất hóa đơn VAT</strong></span><input type="checkbox" class="shop-switch" id="vatOn"></label>' +
      '<div class="vat-form" id="vatForm" hidden>' +
        '<div class="co-chip-row vat-type"><button type="button" class="chip" data-vat-type="company">Công ty / tổ chức</button><button type="button" class="chip" data-vat-type="personal">Cá nhân / hộ kinh doanh</button></div>' +
        '<label class="vat-field"><span>Mã số thuế <b>*</b></span><input class="field-input" id="vatTax" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="VD: 0312345678"><em class="vat-err" id="vatTaxErr"></em></label>' +
        '<label class="vat-field"><span>Email nhận hóa đơn <b>*</b></span><input class="field-input" id="vatMail" type="email" inputmode="email" autocomplete="email" placeholder="ketoan@congty.vn"><em class="vat-err" id="vatMailErr"></em></label>' +
        '<label class="vat-field"><span id="vatNameLabel">Tên công ty</span><input class="field-input" id="vatName" autocomplete="organization" placeholder="Không bắt buộc"></label>' +
        '<label class="vat-field"><span>Địa chỉ xuất hóa đơn</span><input class="field-input" id="vatAddr" autocomplete="street-address" placeholder="Không bắt buộc"></label>' +
      '</div>';
    var $ = function (id) { return document.getElementById(id); };
    var on = $('vatOn'), form = $('vatForm');
    $('vatTax').value = data.taxCode; $('vatMail').value = data.email; $('vatName').value = data.name; $('vatAddr').value = data.address;

    function paint() {
      on.checked = data.on; form.hidden = !data.on;
      el.classList.toggle('is-on', data.on);
      Array.prototype.forEach.call(el.querySelectorAll('[data-vat-type]'), function (b) { b.classList.toggle('active', b.getAttribute('data-vat-type') === data.type); });
      $('vatNameLabel').textContent = data.type === 'company' ? 'Tên công ty / tổ chức' : 'Họ tên / tên hộ kinh doanh';
      var te = touched.tax ? checkTax(data.taxCode) : '', me = touched.mail ? checkMail(data.email) : '';
      $('vatTaxErr').textContent = te; $('vatTax').classList.toggle('is-invalid', !!te);
      $('vatMailErr').textContent = me; $('vatMail').classList.toggle('is-invalid', !!me);
    }
    function persist() { write({ type: data.type, taxCode: data.taxCode, email: data.email, name: data.name, address: data.address }); }
    on.addEventListener('change', function () { data.on = on.checked; paint(); if (data.on) setTimeout(function () { (data.taxCode ? $('vatMail') : $('vatTax')).focus(); }, 50); });
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-vat-type]'); if (b) { data.type = b.getAttribute('data-vat-type'); persist(); paint(); } });
    [['vatTax', 'taxCode', 'tax'], ['vatMail', 'email', 'mail'], ['vatName', 'name'], ['vatAddr', 'address']].forEach(function (f) {
      var inp = $(f[0]);
      inp.addEventListener('input', function () { data[f[1]] = inp.value.trim(); persist(); if (f[2] && touched[f[2]]) paint(); });
      inp.addEventListener('blur', function () { if (f[2]) { touched[f[2]] = true; paint(); } });
    });
    paint();

    return {
      /* Gọi trước khi đặt hàng. Trả về { ok, value } — value null khi khách không lấy hóa đơn. */
      validate: function () {
        if (!data.on) return { ok: true, value: null };
        touched.tax = touched.mail = true; paint();
        var err = checkTax(data.taxCode) || checkMail(data.email);
        if (err) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          (checkTax(data.taxCode) ? $('vatTax') : $('vatMail')).focus({ preventScroll: true });
          return { ok: false, message: 'Hóa đơn VAT: ' + err };
        }
        return { ok: true, value: { type: data.type, taxCode: data.taxCode, email: data.email, name: data.name, address: data.address } };
      }
    };
  }

  /* Khối hiển thị trong trang chi tiết đơn. */
  function summaryHtml(v) {
    if (!v) return '';
    return '<div class="vat-summary"><strong>Hóa đơn VAT</strong><div><span>Mã số thuế</span><b>' + esc(v.taxCode) + '</b></div>' +
      (v.name ? '<div><span>Đơn vị</span><b>' + esc(v.name) + '</b></div>' : '') +
      '<div><span>Gửi tới</span><b>' + esc(v.email) + '</b></div></div>';
  }

  window.vatInvoice = { mount: mount, summaryHtml: summaryHtml, checkTax: checkTax, checkMail: checkMail };
})();
