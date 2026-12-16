/* Tiện ích giao diện dùng chung cho luồng đặt nước: hộp xác nhận và bottom sheet. */
(function () {
  function device() { return document.querySelector('.device') || document.body; }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Bottom sheet: open(sheetEl) / close(sheetEl). Mỗi sheet có backdrop riêng (sheet.dataset.backdrop = id). */
  function backdropFor(sheet) {
    var id = sheet.getAttribute('data-backdrop');
    var el = id && document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'sheet-backdrop';
      el.id = (sheet.id || 'sheet') + 'Backdrop';
      sheet.parentNode.insertBefore(el, sheet);
      sheet.setAttribute('data-backdrop', el.id);
      el.addEventListener('click', function () { closeSheet(sheet); });
    }
    return el;
  }
  function openSheet(sheet) {
    var backdrop = backdropFor(sheet);
    sheet.removeAttribute('inert');
    sheet.setAttribute('aria-hidden', 'false');
    sheet.classList.add('is-open');
    backdrop.classList.add('is-open');
  }
  function closeSheet(sheet) {
    var backdrop = backdropFor(sheet);
    sheet.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.setAttribute('inert', '');
    if (typeof sheet._onClose === 'function') { var fn = sheet._onClose; sheet._onClose = null; fn(); }
  }

  /* Hộp xác nhận: cafeUi.confirm({ title, text, confirmLabel, cancelLabel, danger }) → Promise<boolean> */
  var confirmSheet = null;
  function ensureConfirm() {
    if (confirmSheet) return confirmSheet;
    confirmSheet = document.createElement('div');
    confirmSheet.className = 'sheet confirm-sheet cafe-confirm-sheet';
    confirmSheet.id = 'cafeConfirmSheet';
    confirmSheet.setAttribute('role', 'alertdialog');
    confirmSheet.setAttribute('aria-modal', 'true');
    confirmSheet.setAttribute('aria-labelledby', 'cafeConfirmTitle');
    confirmSheet.setAttribute('aria-hidden', 'true');
    confirmSheet.setAttribute('inert', '');
    /* v2.5.0 — Figma 53:35332/35717: sheet xác nhận có thanh kéo + nút đóng (X). */
    confirmSheet.innerHTML = '<div class="sheet-handle"></div><button class="sheet-close c8-confirm-x" type="button" aria-label="Đóng" onclick="document.getElementById(\'cafeConfirmCancel\').click()"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
      '<div class="confirm-icon" id="cafeConfirmIcon"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></div>' +
      '<div class="confirm-title" id="cafeConfirmTitle"></div>' +
      '<p class="confirm-text" id="cafeConfirmText"></p>' +
      '<div class="sheet-footer"><button class="btn btn-lg btn-neutral" type="button" id="cafeConfirmCancel">Không</button>' +
      '<button class="btn btn-lg btn-danger" type="button" id="cafeConfirmOk">Đồng ý</button></div>';
    device().appendChild(confirmSheet);
    return confirmSheet;
  }
  function confirm(opts) {
    opts = opts || {};
    var sheet = ensureConfirm();
    sheet.querySelector('#cafeConfirmTitle').textContent = opts.title || 'Xác nhận';
    sheet.querySelector('#cafeConfirmText').textContent = opts.text || '';
    /* v2.5.0 — Sheet xác nhận dạng "giàu" (Figma 53:39653): tiêu đề trái, phụ đề, nội dung HTML riêng, không icon. */
    var rich = sheet.querySelector('#cafeConfirmRich');
    if (!rich) { rich = document.createElement('div'); rich.id = 'cafeConfirmRich'; sheet.querySelector('#cafeConfirmText').insertAdjacentElement('afterend', rich); }
    rich.innerHTML = opts.html || ''; sheet.classList.toggle('is-rich', !!opts.html);
    var ok = sheet.querySelector('#cafeConfirmOk');
    var cancel = sheet.querySelector('#cafeConfirmCancel');
    ok.textContent = opts.confirmLabel || 'Đồng ý';
    cancel.textContent = opts.cancelLabel || 'Không';
    ok.className = 'btn btn-lg ' + (opts.danger === false ? 'btn-primary' : 'btn-danger');
    /* v2.1.0 — Figma: icon trong vòng tròn xám; không truyền icon → thùng rác (huỷ/xoá) hoặc chữ i (xác nhận thường). */
    sheet.querySelector('#cafeConfirmIcon').innerHTML = opts.icon || (opts.danger === false ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>');
    return new Promise(function (resolve) {
      var done = false;
      function finish(value) {
        if (done) return;
        done = true;
        ok.removeEventListener('click', onOk);
        cancel.removeEventListener('click', onCancel);
        sheet._onClose = null;
        closeSheet(sheet);
        resolve(value);
      }
      function onOk() { finish(true); }
      function onCancel() { finish(false); }
      ok.addEventListener('click', onOk);
      cancel.addEventListener('click', onCancel);
      openSheet(sheet);
      sheet._onClose = function () { if (!done) { done = true; ok.removeEventListener('click', onOk); cancel.removeEventListener('click', onCancel); resolve(false); } };
      window.requestAnimationFrame(function () { cancel.focus({ preventScroll: true }); });
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var open = Array.prototype.slice.call(document.querySelectorAll('.sheet.is-open[data-cafe-sheet], .cafe-confirm-sheet.is-open'));
    if (open.length) closeSheet(open[open.length - 1]);
  });

  window.cafeUi = { confirm: confirm, openSheet: openSheet, closeSheet: closeSheet, escapeHtml: escapeHtml };
})();
