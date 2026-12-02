// Linked accounts screen — prototype interactions.
(function () {
  const list = document.getElementById('providerList');
  if (!list) return;

  /* Trạng thái liên kết dùng chung với màn đăng nhập (login.js ghi khoá
     cosmo8-linked-<provider> khi đăng nhập/đăng ký bằng Google/Zalo). */
  const linkKey = (p) => 'cosmo8-linked-' + p;
  function stored(p) { try { return localStorage.getItem(linkKey(p)); } catch (e) { return null; } }
  function store(p, on) {
    try { if (on) localStorage.setItem(linkKey(p), '1'); else localStorage.setItem(linkKey(p), '0'); } catch (e) { /* riêng tư */ }
  }
  list.querySelectorAll('.acct-row[data-provider]').forEach((row) => {
    const v = stored(row.dataset.provider);
    if (v === '1') row.dataset.linked = 'true';
    if (v === '0') row.dataset.linked = 'false';
  });

  function linkedCount() {
    // phone (primary) always counts as 1 sign-in method
    return 1 + list.querySelectorAll('.acct-row[data-linked="true"]').length;
  }

  function render(row) {
    const linked = row.dataset.linked === 'true';
    const sub = row.querySelector('.la-sub');
    const btn = row.querySelector('.la-action');
    if (linked) {
      sub.textContent = row.dataset.email || 'Linked';
      btn.textContent = 'Unlink';
      btn.dataset.action = 'unlink';
      btn.className = 'btn btn-sm btn-danger-soft la-action';   /* gỡ = hành động phá */
    } else {
      sub.textContent = 'Not linked';
      btn.textContent = 'Link';
      btn.dataset.action = 'link';
      btn.className = 'btn btn-sm btn-secondary la-action';     /* thứ tự class chuẩn của app */
    }
  }

  /* ── Sheet xác nhận (BR-07 PS25) ──
     Liên kết và gỡ liên kết đều đổi ĐƯỜNG VÀO TÀI KHOẢN, nên không đổi ngay khi
     chạm: liên kết cần nói trước là sẽ chuyển sang nhà cung cấp, gỡ cần cảnh báo
     mất đường đăng nhập đó. Dùng .sheet dùng chung của app. */
  const $ = (id) => document.getElementById(id);
  let pendingRow = null;

  function openSheet(sheet, backdrop) {
    sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('is-open');
  }
  function closeSheet(sheet, backdrop) {
    sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
  }
  const unlinkSheet = $('unlinkSheet'), unlinkBackdrop = $('unlinkBackdrop');

  function providerOf(row) {
    return (row.querySelector('.acct-row-label') || {}).textContent || 'this account';
  }

  list.querySelectorAll('.la-action').forEach((btn) => {
    const row = btn.closest('.acct-row');
    if (row.dataset.linked === 'true') row.dataset.email = row.querySelector('.la-sub').textContent;
    btn.addEventListener('click', () => {
      const linked = row.dataset.linked === 'true';
      pendingRow = row;
      const name = providerOf(row);

      /* LIÊN KẾT: đi thẳng sang màn xác thực của nhà cung cấp (OAuth) — chính
         màn đó đã là bước xác nhận rồi, chèn thêm popup của mình là thừa một
         bước. Chỉ GỠ mới cần hỏi lại, vì nó phá một đường đăng nhập. */
      if (!linked) {
        if (window.appLoading) window.appLoading.show('Connecting to ' + name + '…');
        setTimeout(() => {
          if (window.appLoading) window.appLoading.hide();
          row.dataset.linked = 'true';
          store(row.dataset.provider, true);
          render(row);
          if (window.appToast) window.appToast.show(name + ' linked.', 'success');
        }, 900);
        return;
      }

      /* ⛔ Không cho gỡ đường vào cuối cùng (BR-02 AU22) — phải NÓI RÕ vì sao,
         không chặn im lặng. */
      if (linkedCount() <= 1) {
        $('unlinkTitle').textContent = "Can't unlink " + name;
        $('unlinkText').textContent =
          'This is your last sign-in method besides your phone number. Link another one first.';
        $('unlinkConfirm').hidden = true;
        $('unlinkCancel').textContent = 'Got it';
        openSheet(unlinkSheet, unlinkBackdrop);
        return;
      }

      $('unlinkTitle').textContent = 'Unlink ' + name + '?';
      $('unlinkText').textContent = "You won't be able to sign in with " + name +
        ' anymore. You can link it again later.';
      $('unlinkConfirm').hidden = false;
      $('unlinkCancel').textContent = 'Cancel';
      openSheet(unlinkSheet, unlinkBackdrop);
    });
  });

  $('unlinkConfirm').addEventListener('click', () => {
    const name = providerOf(pendingRow);
    closeSheet(unlinkSheet, unlinkBackdrop);
    pendingRow.dataset.linked = 'false';
    store(pendingRow.dataset.provider, false);
    render(pendingRow);
    if (window.appToast) window.appToast.show(name + ' unlinked.', 'info');
  });

  $('unlinkCancel').addEventListener('click', () => closeSheet(unlinkSheet, unlinkBackdrop));
  unlinkBackdrop.addEventListener('click', () => closeSheet(unlinkSheet, unlinkBackdrop));
})();
