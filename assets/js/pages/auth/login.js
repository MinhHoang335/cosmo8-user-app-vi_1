  (function () {
    /* ── Demo credentials (prototype has no backend / real OTP) ── */
    var DEMO_PHONE = '0912 000 133';
    var DEMO_PW = 'cosmo1234';
    var DEMO_OTP = '123456';
    var MAX_ATTEMPTS = 5;     /* wrong-password lockout threshold */
    var LOCK_SECONDS = 30;
    var RESEND_SECONDS = 120;      /* BR-02 AU38: chờ 2 phút mới cho gửi lại mã */
    var MAX_RESENDS = 3;           /* BR-02 AU38: quá 3 lần gửi mã → khoá THIẾT BỊ 1 ngày */

    /* Show/hide password icons (same pair as Change password) */
    var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    var $ = function (id) { return document.getElementById(id); };
    var otpDigits = Array.prototype.slice.call(document.querySelectorAll('.otp-digit'));

    /* Toast now uses the shared window.appToast (see user-app.js). */
    function toast(msg, type) { if (window.appToast) window.appToast.show(msg, type); }

    /* ── Step navigation ── */
    function show(stepId) {
      document.querySelectorAll('.step').forEach(function (s) { s.classList.remove('active'); });
      var el = $(stepId);
      el.classList.add('active');
      el.scrollTop = 0;
    }

    /* ── Password show/hide (wired for every .toggle-pw) ── */
    Array.prototype.slice.call(document.querySelectorAll('.toggle-pw')).forEach(function (btn) {
      btn.innerHTML = EYE;
      btn.addEventListener('click', function () {
        var inp = $(btn.dataset.toggle);
        var showPw = inp.type === 'password';
        inp.type = showPw ? 'text' : 'password';
        btn.innerHTML = showPw ? EYE_OFF : EYE;
        btn.classList.toggle('is-on', showPw);
        btn.setAttribute('aria-pressed', showPw ? 'true' : 'false');
        btn.setAttribute('aria-label', showPw ? 'Hide password' : 'Show password');
      });
    });

    /* ── Validation helpers ── */
    function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
    function isPhone(v) { return /^(0\d{9}|\+84\d{9})$/.test(v.replace(/\s+/g, '')); }
    function maskContact(v) {
      v = v.trim();
      var d = v.replace(/\s/g, '');
      if (/^\+?\d{7,}$/.test(d)) return d.slice(0, 4) + ' *** ' + d.slice(-3);
      return v;
    }
    function paintReqs(reqsEl, v) {
      var met = {
        len: v.length >= 8,
        upper: /[A-Z]/.test(v),
        number: /[0-9]/.test(v),
        special: /[^A-Za-z0-9]/.test(v)
      };
      Object.keys(met).forEach(function (k) {
        reqsEl.querySelector('[data-req="' + k + '"]').classList.toggle('is-met', met[k]);
      });
      return met.len && met.upper && met.number && met.special;
    }
    function setErr(input, errEl, show) {
      input.classList.toggle('error', show);
      if (errEl) errEl.hidden = !show;
    }

    /* Shared state carried between steps */
    var pendingContact = '';
    var otpContext = 'signin';

    /* ══════════════ SIGN IN + lockout ══════════════ */
    var liContact = $('li-contact'), liPw = $('li-pw');
    var liContactErr = $('li-contact-err'), liPwErr = $('li-pw-err');
    var liAlert = $('li-alert'), liAlertText = liAlert.querySelector('.alert-text');
    var liSubmit = $('li-submit');
    /* v2.1.0 — Figma: nút "Face ID / vân tay" — máy đã bật Face ID (Cài đặt) và đã quen → vào thẳng; chưa bật → hướng dẫn. */
    var liBio = $('li-bio');
    if (liBio) liBio.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('cosmo8-biometric') === 'on' && localStorage.getItem('cosmo8-trusted-device'); } catch (e) {}
      if (!on) { if (window.appToast) window.appToast.info('Đăng nhập bằng mật khẩu, rồi bật Face ID trong Tôi › Cài đặt'); return; }
      window.appLoading.show('Đang xác thực…');
      setTimeout(function () { window.location.href = '../home/home.html'; }, 900);
    });
    var failed = 0, locked = false, lockTimer = null;

    function showAlert(msg) { liAlertText.textContent = msg; liAlert.hidden = false; }
    function hideAlert() { liAlert.hidden = true; }

    function startLockout() {
      locked = true;
      liSubmit.disabled = true;
      var s = LOCK_SECONDS;
      function tick() { showAlert('Too many failed attempts. Try again in 0:' + String(s).padStart(2, '0') + '.'); }
      tick();
      if (lockTimer) clearInterval(lockTimer);
      lockTimer = setInterval(function () {
        s--;
        if (s <= 0) {
          clearInterval(lockTimer);
          locked = false;
          failed = 0;
          liSubmit.disabled = false;
          hideAlert();
        } else { tick(); }
      }, 1000);
    }

    function signIn() {
      if (locked) return;
      var c = liContact.value.trim();
      var p = liPw.value;
      setErr(liContact, liContactErr, c.length === 0);
      setErr(liPw, liPwErr, p.length === 0);
      if (c.length === 0) { liContact.focus(); return; }
      if (p.length === 0) { liPw.focus(); return; }

      if (p !== DEMO_PW) {                       /* wrong password */
        failed++;
        liPw.classList.add('error');
        liPwErr.hidden = true;
        var left = MAX_ATTEMPTS - failed;
        if (left <= 0) { startLockout(); }
        else { showAlert('Incorrect password. ' + left + ' attempt' + (left === 1 ? '' : 's') + ' remaining.'); }
        liPw.focus();
        return;
      }

      failed = 0; hideAlert();                   /* mật khẩu đúng */
      pendingContact = c;

      /* ⭐ CỔNG THIẾT BỊ (BR-02 AU29/AU30) — mật khẩu đúng KHÔNG có nghĩa là vào được.
         Thiết bị QUEN  → vào thẳng, KHÔNG gửi OTP.
         Thiết bị LẠ    → bắt buộc OTP; mật khẩu một mình không đủ.
         Prototype mô phỏng "quen" bằng localStorage; sản phẩm thật neo bằng
         device_secret do server cấp và giữ trong Keychain/Keystore (AU31) —
         KHÔNG dùng chuỗi client tự khai. */
      if (isTrustedDevice()) {
        window.appLoading.show('Signing in…');
        setTimeout(function () { window.location.href = '../home/home.html'; }, 800);
        return;
      }
      goOtp('signin');
    }

    /* Máy này đã từng đăng nhập thành công chưa (AU30: một lần thành công = thành quen) */
    var TRUST_KEY = 'cosmo8-trusted-device';
    function isTrustedDevice() {
      try { return localStorage.getItem(TRUST_KEY) === '1'; } catch (e) { return false; }
    }
    function trustThisDevice() {
      try { localStorage.setItem(TRUST_KEY, '1'); } catch (e) { /* chế độ riêng tư — bỏ qua */ }
    }

    liContact.addEventListener('input', function () { setErr(liContact, liContactErr, false); });
    liPw.addEventListener('input', function () { setErr(liPw, liPwErr, false); if (!locked) hideAlert(); });
    liPw.addEventListener('keydown', function (e) { if (e.key === 'Enter') signIn(); });
    liSubmit.addEventListener('click', signIn);

    /* Demo account quick-fill */
    $('demo-fill').addEventListener('click', function () {
      liContact.value = DEMO_PHONE;
      liPw.value = DEMO_PW;
      setErr(liContact, liContactErr, false);
      setErr(liPw, liPwErr, false);
      hideAlert();
    });

    /* ══════════════ SOCIAL — Google / Zalo (BR-02 AU19–AU23, AU39) ══════════════
       Apple ⏸️ hoãn (PM 2026-09-23) nên màn chỉ có Google + Zalo.
       Prototype không gọi nhà cung cấp thật: "đã liên kết chưa" nhớ bằng
       localStorage (cosmo8-linked-<provider>), thay cho bảng liên kết ở backend. */
    var socialProvider = null;     /* đang đi luồng social của nhà cung cấp nào */
    var PROVIDER_ACCT = {
      Google: { name: 'Homa Đoàn', sub: 'homa.doan@gmail.com', shown: 'homa.doan@gmail.com' },
      Zalo:   { name: 'Homa Đoàn', sub: 'Zalo account',         shown: 'Homa Đoàn' }
    };
    function linkKey(p) { return 'cosmo8-linked-' + p.toLowerCase(); }
    function isLinked(p) { try { return localStorage.getItem(linkKey(p)) === '1'; } catch (e) { return false; } }
    function setLinked(p) { try { localStorage.setItem(linkKey(p), '1'); } catch (e) { /* riêng tư — bỏ qua */ } }
    function samePhone(a, b) { return a.replace(/\s+/g, '') === b.replace(/\s+/g, ''); }

    var pvSheet = $('providerSheet'), pvBackdrop = $('providerBackdrop');
    function openProviderSheet(p) {
      socialProvider = p;
      $('pv-name').textContent = p;
      $('pv-acct-name').textContent = PROVIDER_ACCT[p].name;
      $('pv-acct-sub').textContent = PROVIDER_ACCT[p].sub;
      var src = document.querySelector('.btn-social[data-provider="' + p + '"] .social-icon');
      $('pv-icon').innerHTML = src ? src.innerHTML : '';
      pvSheet.classList.add('is-open');
      pvSheet.setAttribute('aria-hidden', 'false');
      pvBackdrop.classList.add('is-open');
    }
    function closeProviderSheet() {
      pvSheet.classList.remove('is-open');
      pvSheet.setAttribute('aria-hidden', 'true');
      pvBackdrop.classList.remove('is-open');
    }
    /* AU23 — huỷ ở nhà cung cấp: về màn đăng nhập, còn đủ lựa chọn khác, nói rõ. */
    function cancelProvider() {
      var p = socialProvider;
      closeProviderSheet();
      socialProvider = null;
      showAlert(p + ' sign-in was cancelled. Choose another way to sign in.');
    }

    Array.prototype.slice.call(document.querySelectorAll('.btn-social')).forEach(function (b) {
      b.addEventListener('click', function () {
        hideAlert();
        window.appLoading.show('Connecting to ' + b.dataset.provider + '…');
        setTimeout(function () {
          window.appLoading.hide();
          openProviderSheet(b.dataset.provider);
        }, 700);
      });
    });

    $('pv-account').addEventListener('click', function () {
      var p = socialProvider;
      closeProviderSheet();
      if (isLinked(p)) {
        /* AU21 — đã liên kết: thiết bị QUEN vào thẳng; thiết bị LẠ vẫn OTP một lần
           (AU29/AU39: social ⛔ không phải đường tắt vượt cổng thiết bị). */
        if (isTrustedDevice()) {
          window.appLoading.show('Signing in with ' + p + '…');
          setTimeout(function () { window.location.href = '../home/home.html'; }, 800);
          return;
        }
        pendingContact = DEMO_PHONE;     /* SĐT đã gắn với tài khoản social này */
        pendingChannel = 'zalo';
        goOtp('social-trust');
        return;
      }
      /* AU20 — chưa liên kết: phải nối một SĐT bằng OTP trước. */
      $('sl-provider').textContent = p;
      $('sl-phone').value = '';
      setErr($('sl-phone'), $('sl-phone-err'), false);
      show('step-social-link');
      setTimeout(function () { $('sl-phone').focus(); }, 100);
    });
    $('pv-cancel').addEventListener('click', cancelProvider);
    $('providerClose').addEventListener('click', cancelProvider);
    pvBackdrop.addEventListener('click', cancelProvider);

    /* Nối SĐT: cùng sheet chọn kênh + cùng màn OTP với đăng ký (AU36). */
    var slPhone = $('sl-phone');
    function socialLinkPhone() {
      var ok = isPhone(slPhone.value.trim());
      setErr(slPhone, $('sl-phone-err'), !ok);
      if (!ok) { slPhone.focus(); return; }
      pendingContact = slPhone.value.trim();
      openChannelSheet('social-link');
    }
    slPhone.addEventListener('input', function () { setErr(slPhone, $('sl-phone-err'), false); });
    slPhone.addEventListener('keydown', function (e) { if (e.key === 'Enter') socialLinkPhone(); });
    $('sl-phone-submit').addEventListener('click', socialLinkPhone);
    $('sl-demo-fill').addEventListener('click', function () {
      slPhone.value = DEMO_PHONE;
      setErr(slPhone, $('sl-phone-err'), false);
    });

    /* ══════════════ SIGN UP ══════════════ */
    var rgPhone = $('rg-phone');
    var rgLast = $('rg-last'), rgFirst = $('rg-first'), rgPw = $('rg-pw'), rgPw2 = $('rg-pw2');
    var rgReqs = $('rg-reqs'), rgTerms = $('rg-terms');

    /* ── Bước 2a: chỉ số điện thoại → gửi OTP ──
       BR-02 AU7 "Thứ tự: OTP trước → form sau". Khách chưa qua OTP thì chưa phải
       điền gì, nên nhập sai số / không nhận được mã cũng không mất công form. */
    /* ── Bottom sheet chọn kênh nhận mã (BR-02 AU36) ──
       Bấm "Send verification code" → mở sheet; chọn kênh xong mới thật sự gửi.
       P1 chỉ Zalo bấm được, SMS để nguyên chỗ ở trạng thái chưa khả dụng. */
    var chSheet = $('channelSheet'), chBackdrop = $('channelBackdrop');
    var channelFlow = 'register';   /* sheet phục vụ luồng nào: 'register' | 'forgot' */

    function openChannelSheet(flow) {
      channelFlow = flow || 'register';
      $('channelPhone').textContent = pendingContact;
      chSheet.classList.add('is-open');
      chSheet.setAttribute('aria-hidden', 'false');
      chBackdrop.classList.add('is-open');
    }
    function closeChannelSheet() {
      chSheet.classList.remove('is-open');
      chSheet.setAttribute('aria-hidden', 'true');
      chBackdrop.classList.remove('is-open');
    }

    function registerPhone() {
      var phoneOk = isPhone(rgPhone.value.trim());
      setErr(rgPhone, $('rg-phone-err'), !phoneOk);
      if (!phoneOk) { rgPhone.focus(); return; }
      pendingContact = rgPhone.value.trim();
      openChannelSheet('register');
    }

    chSheet.querySelectorAll('.channel-opt').forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (opt.disabled) return;
        pendingChannel = opt.dataset.channel || 'zalo';
        closeChannelSheet();
        goOtp(channelFlow);
      });
    });
    $('channelClose').addEventListener('click', closeChannelSheet);
    chBackdrop.addEventListener('click', closeChannelSheet);
    rgPhone.addEventListener('input', function () { setErr(rgPhone, $('rg-phone-err'), false); });
    rgPhone.addEventListener('keydown', function (e) { if (e.key === 'Enter') registerPhone(); });
    $('rg-phone-submit').addEventListener('click', registerPhone);

    /* ── Bước 2b: form hồ sơ, chỉ mở sau khi OTP đúng ──
       Tên tách first/last (chốt PM 2026-08-17) để map thẳng sang firstName/lastName
       của POS member. Số điện thoại hiển thị khoá, không cho sửa. */
    function register() {
      var lastOk = rgLast.value.trim().length > 0;
      var firstOk = rgFirst.value.trim().length > 0;
      var pwOk = paintReqs(rgReqs, rgPw.value);
      var matchOk = rgPw2.value.length > 0 && rgPw2.value === rgPw.value;
      var termsOk = rgTerms.checked;

      setErr(rgLast, $('rg-last-err'), !lastOk);
      setErr(rgFirst, $('rg-first-err'), !firstOk);
      rgPw.classList.toggle('error', rgPw.value.length > 0 && !pwOk);
      setErr(rgPw2, $('rg-pw2-err'), !matchOk);
      $('rg-terms-err').hidden = termsOk;

      if (!lastOk) { rgLast.focus(); return; }
      if (!firstOk) { rgFirst.focus(); return; }
      if (!pwOk) { rgPw.focus(); return; }
      if (!matchOk) { rgPw2.focus(); return; }
      if (!termsOk) { return; }

      trustThisDevice();          /* AU28: đăng ký xong là máy này thành quen luôn */
      if (socialProvider) setLinked(socialProvider);   /* đăng ký từ social → nối luôn nhà cung cấp đó */
      window.appLoading.show('Creating your account…');
      setTimeout(function () { window.location.href = '../home/home.html'; }, 1000);
    }
    rgLast.addEventListener('input', function () { setErr(rgLast, $('rg-last-err'), false); });
    rgFirst.addEventListener('input', function () { setErr(rgFirst, $('rg-first-err'), false); });
    rgPw.addEventListener('input', function () { paintReqs(rgReqs, rgPw.value); rgPw.classList.remove('error'); });
    rgPw2.addEventListener('input', function () { setErr(rgPw2, $('rg-pw2-err'), false); });
    rgTerms.addEventListener('change', function () { if (rgTerms.checked) $('rg-terms-err').hidden = true; });
    $('rg-submit').addEventListener('click', register);
    /* v2.4.0 — Figma Đăng ký 4: nút TẠO TÀI KHOẢN ở trạng thái Disabled (xám) cho tới khi điền đủ họ tên, mật khẩu đạt 4 điều kiện, nhập lại khớp và tích đồng ý. */
    function syncRg() {
      var ok = rgLast.value.trim() && rgFirst.value.trim() && /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/.test(rgPw.value) && rgPw2.value === rgPw.value && rgTerms.checked;
      $('rg-submit').disabled = !ok;
    }
    [rgLast, rgFirst, rgPw, rgPw2].forEach(function (el) { el.addEventListener('input', syncRg); });
    rgTerms.addEventListener('change', syncRg); syncRg();

    /* ══════════════ FORGOT PASSWORD ══════════════ */
    /* Hai đường vào, hai cách gửi mã (chốt PM 2026-09-11):
       - gõ SĐT   → mở sheet chọn kênh trước (BR-02 AU36), Zalo bấm được, SMS Coming soon.
       - gõ email → mã đi THẲNG qua email, KHÔNG mở sheet. Sheet mà liệt kê thêm Zalo
         thì màn hình đang nói cho người gõ biết email đó gắn với số nào — đúng cái
         AC-7 cấm. Sheet vì vậy không bao giờ có dòng Email. */
    var fgContact = $('fg-contact');
    function forgot() {
      var c = fgContact.value.trim();
      var phoneOk = isPhone(c), emailOk = isEmail(c);
      setErr(fgContact, $('fg-contact-err'), !(phoneOk || emailOk));
      if (!phoneOk && !emailOk) { fgContact.focus(); return; }
      pendingContact = c;
      if (emailOk) { pendingChannel = 'email'; goOtp('forgot'); return; }
      pendingChannel = 'zalo';
      openChannelSheet('forgot');
    }
    fgContact.addEventListener('input', function () { setErr(fgContact, $('fg-contact-err'), false); });
    fgContact.addEventListener('keydown', function (e) { if (e.key === 'Enter') forgot(); });
    $('fg-submit').addEventListener('click', forgot);

    /* ══════════════ OTP (shared) ══════════════ */
    var pendingChannel = 'zalo';   /* kênh gửi mã đã chọn ở bước nhập số */
    var CHANNEL_LABEL = { zalo: 'Zalo', sms: 'SMS', email: 'email' };

    var otpErr = $('otp-err');
    var otpConfirmBtn = $('otp-confirm');
    var MAX_OTP_ATTEMPTS = 5;   /* wrong-code limit before the code is invalidated */
    var otpFailed = 0;
    var resendCount = 0;   /* số lần đã bấm gửi lại mã trong phiên đăng ký này */
    var countdownTimer = null;

    function clearOtp() {
      otpDigits.forEach(function (d) { d.value = ''; });
      otpErr.hidden = true;
    }
    function startCountdown() {
      var sec = RESEND_SECONDS;
      var el = $('countdown'), btn = $('resend-btn');
      function fmt(t) { return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
      el.style.display = '';
      el.textContent = fmt(sec);
      btn.disabled = true;
      if (countdownTimer) clearInterval(countdownTimer);
      countdownTimer = setInterval(function () {
        sec--;
        el.textContent = fmt(sec);
        if (sec <= 0) { clearInterval(countdownTimer); el.style.display = 'none'; btn.disabled = false; }
      }, 1000);
    }

    function goOtp(ctx) {
      otpContext = ctx;
      otpFailed = 0;
      resendCount = 0;
      otpConfirmBtn.disabled = false;
      clearOtp();
      $('otp-phone').textContent = maskContact(pendingContact);
      var chEl = $('otp-channel-name');
      if (chEl) chEl.textContent = CHANNEL_LABEL[pendingChannel] || 'Zalo';
      $('otp-title').textContent = (ctx === 'register' || ctx === 'social-link') ? 'Verify your number'
                                  : ctx === 'forgot' ? 'Reset password'
                                  : ctx === 'social-trust' ? 'Verify this device' : 'OTP Verification';
      window.appLoading.show('Sending code via ' + (CHANNEL_LABEL[pendingChannel] || 'Zalo') + '…');
      setTimeout(function () {
        window.appLoading.hide();
        show('step-otp');
        startCountdown();
        setTimeout(function () { otpDigits[0].focus(); }, 100);
      }, 900);
    }

    function confirmOtp() {
      var code = otpDigits.map(function (d) { return d.value.trim(); }).join('');
      if (code.length < 6) {
        var empty = otpDigits.filter(function (d) { return !d.value.trim(); })[0];
        if (empty) empty.focus();
        return;
      }
      if (code !== DEMO_OTP) {
        otpFailed++;
        var otpLeft = MAX_OTP_ATTEMPTS - otpFailed;
        clearOtp();
        otpErr.hidden = false;
        if (otpLeft <= 0) {
          /* Code invalidated — force the user to request a new one */
          otpErr.textContent = 'Too many incorrect attempts. Please request a new code.';
          otpConfirmBtn.disabled = true;
          if (countdownTimer) clearInterval(countdownTimer);
          $('countdown').style.display = 'none';
          $('resend-btn').disabled = false;
        } else {
          otpErr.textContent = 'Incorrect code. ' + otpLeft + ' attempt' + (otpLeft === 1 ? '' : 's') + ' remaining.';
          otpDigits[0].focus();
        }
        return;
      }
      otpErr.hidden = true;
      if (otpContext === 'forgot') {
        show('step-reset');
        setTimeout(function () { $('rs-pw').focus(); }, 100);
        return;
      }
      if (otpContext === 'social-link' && samePhone(pendingContact, DEMO_PHONE)) {
        /* SĐT này ĐÃ có tài khoản → nối nhà cung cấp vào đúng tài khoản đó,
           ⛔ không tạo tài khoản thứ hai (AU39). */
        setLinked(socialProvider);
        trustThisDevice();
        window.appLoading.show('Linking ' + socialProvider + ' to your account…');
        setTimeout(function () { window.location.href = '../home/home.html'; }, 1000);
        return;
      }
      if (otpContext === 'register' || otpContext === 'social-link') {
        /* OTP đúng → GIỜ mới hỏi hồ sơ (BR-02 AU7). Số đã xác thực hiện khoá ở form.
           Đi từ social (SĐT mới) thì vẫn đúng form này — cùng 4 trường bắt buộc
           (AU8) và cùng ô đồng ý điều khoản (AU9); chỉ thêm dòng khoá cho biết
           đang nối với nhà cung cấp nào. */
        $('rg-phone-shown').textContent = pendingContact;
        var fromSocial = otpContext === 'social-link';
        $('rg-social').hidden = !fromSocial;
        if (fromSocial) {
          $('rg-social-shown').textContent = socialProvider + ' · ' + PROVIDER_ACCT[socialProvider].shown;
        }
        show('step-register');
        setTimeout(function () { $('rg-last').focus(); }, 100);
        return;
      }
      trustThisDevice();          /* AU30: qua được OTP một lần → máy này thành quen */
      window.appLoading.show('Signing in…');
      setTimeout(function () { window.location.href = '../home/home.html'; }, 1000);
    }

    otpDigits.forEach(function (digit, i, all) {
      digit.addEventListener('input', function (e) {
        if (!otpConfirmBtn.disabled) otpErr.hidden = true;   /* keep the lock message while invalidated */
        if (e.target.value && i < all.length - 1) all[i + 1].focus();
      });
      digit.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !e.target.value && i > 0) all[i - 1].focus();
      });
    });

    $('otp-confirm').addEventListener('click', confirmOtp);
    $('otp-demo-fill').addEventListener('click', function () {
      DEMO_OTP.split('').forEach(function (c, i) { if (otpDigits[i]) otpDigits[i].value = c; });
      if (!otpConfirmBtn.disabled) otpErr.hidden = true;   /* still locked until Resend */
      otpDigits[otpDigits.length - 1].focus();
    });
    $('resend-btn').addEventListener('click', function () {
      /* BR-02 AU38: mỗi lần gửi mã là một tin ZNS có phí. Quá MAX_RESENDS thì
         khoá THIẾT BỊ 1 ngày — chống đốt tiền, không phải chống gõ nhầm. */
      resendCount++;
      if (resendCount > MAX_RESENDS) {
        blockDevice();
        return;
      }
      otpFailed = 0;                       /* mã mới → cho thử lại từ đầu */
      otpConfirmBtn.disabled = false;
      clearOtp();
      startCountdown();
      otpDigits[0].focus();
      toast('A new code has been sent. ' + (MAX_RESENDS - resendCount + 1) + ' left today.', 'info');
    });

    /* Khoá thiết bị 24 giờ: chặn cả nhập mã lẫn gửi thêm mã, và nói rõ vì sao. */
    function blockDevice() {
      if (countdownTimer) clearInterval(countdownTimer);
      $('countdown').style.display = 'none';
      $('resend-btn').disabled = true;
      otpConfirmBtn.disabled = true;
      otpDigits.forEach(function (d) { d.disabled = true; });
      otpErr.hidden = false;
      otpErr.textContent = 'Too many code requests. This device is locked for 24 hours.';
      toast('Thiết bị này bị khoá 24 giờ do yêu cầu gửi mã quá nhiều lần.', 'error');
    }
    /* OTP "Go back" returns to whichever flow started it */
    $('otp-back').addEventListener('click', function () {
      show(otpContext === 'register' ? 'step-register-phone'
         : otpContext === 'forgot' ? 'step-forgot'
         : otpContext === 'social-link' ? 'step-social-link' : 'step-login');
    });

    /* ══════════════ RESET PASSWORD ══════════════ */
    var rsPw = $('rs-pw'), rsPw2 = $('rs-pw2'), rsReqs = $('rs-reqs');
    function resetPw() {
      var pwOk = paintReqs(rsReqs, rsPw.value);
      var matchOk = rsPw2.value.length > 0 && rsPw2.value === rsPw.value;
      rsPw.classList.toggle('error', rsPw.value.length > 0 && !pwOk);
      setErr(rsPw2, $('rs-pw2-err'), !matchOk);
      if (!pwOk) { rsPw.focus(); return; }
      if (!matchOk) { rsPw2.focus(); return; }
      window.appLoading.show('Updating password…');
      setTimeout(function () {
        window.appLoading.hide();
        rsPw.value = ''; rsPw2.value = '';
        paintReqs(rsReqs, '');
        goToLogin();
        liContact.value = pendingContact;
        toast('Password updated. Please sign in.', 'success');
      }, 1000);
    }
    rsPw.addEventListener('input', function () { paintReqs(rsReqs, rsPw.value); rsPw.classList.remove('error'); });
    rsPw2.addEventListener('input', function () { setErr(rsPw2, $('rs-pw2-err'), false); });
    rsPw2.addEventListener('keydown', function (e) { if (e.key === 'Enter') resetPw(); });
    $('rs-submit').addEventListener('click', resetPw);
    /* v2.4.0 — Figma Quên mật khẩu 3: CẬP NHẬT MẬT KHẨU Disabled cho tới khi mật khẩu mới đạt điều kiện và nhập lại khớp. */
    function syncRs() { $('rs-submit').disabled = !(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/.test(rsPw.value) && rsPw2.value === rsPw.value); }
    [rsPw, rsPw2].forEach(function (el) { el.addEventListener('input', syncRs); }); syncRs();

    /* ══════════════ Header tiện ích: sáng/tối + ngôn ngữ ══════════════
       Dùng API chung của app (user-app.js): lựa chọn lưu localStorage và áp cho
       TOÀN app, không chỉ màn này — nên khách đổi ở đây thì vào trong vẫn giữ. */
    var themeBtn = $('themeToggle'), langBtn = $('langToggle'), langLabel = $('langLabel');

    function currentIsDark() {
      var mode = window.appTheme.get();
      if (mode === 'dark') return true;
      if (mode === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;   /* system */
    }
    themeBtn.addEventListener('click', function () {
      window.appTheme.set(currentIsDark() ? 'light' : 'dark');
    });

    /* Ngôn ngữ: dropdown 3 lựa chọn. `ko` mới thêm — user-app.js hiện chỉ có bộ
       dịch EN→VI, nên chọn 한국어 sẽ đổi <html lang> nhưng chữ chưa dịch; đó là
       phần nội dung, không phải phần cơ chế. */
    var langMenu = $('langMenu');
    var LANG_SHORT = { en: 'EN', vi: 'VI', ko: 'KO' };

    function paintLang() {
      var cur = window.appLang.get();
      langLabel.textContent = LANG_SHORT[cur] || 'EN';
      langMenu.querySelectorAll('.lang-item').forEach(function (it) {
        it.classList.toggle('is-active', it.dataset.lang === cur);
      });
    }
    function closeLangMenu() {
      langMenu.classList.remove('is-open');
      langBtn.setAttribute('aria-expanded', 'false');
    }
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = langMenu.classList.toggle('is-open');
      langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    langMenu.querySelectorAll('.lang-item').forEach(function (it) {
      it.addEventListener('click', function () {
        window.appLang.set(it.dataset.lang);
        paintLang();
        closeLangMenu();
      });
    });
    document.addEventListener('click', function (e) {
      if (!langMenu.contains(e.target) && e.target !== langBtn) closeLangMenu();
    });
    paintLang();

    /* ══════════════ Cross-step links ══════════════ */
    function goToLogin() { hideAlert(); socialProvider = null; show('step-login'); }
    $('to-forgot').addEventListener('click', function (e) { e.preventDefault(); fgContact.value = liContact.value.trim(); show('step-forgot'); });
    $('to-register').addEventListener('click', function (e) {
      e.preventDefault();
      socialProvider = null;
      $('rg-social').hidden = true;
      show('step-register-phone');
    });
    document.querySelectorAll('[data-goto="login"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); goToLogin(); });
    });
  })();

/* v1.8.8 — Về từ "Xóa tài khoản" (?deleted=1): báo đã nhận yêu cầu. */
(function () {
  if (!/[?&]deleted=1/.test(location.search)) return;
  setTimeout(function () { if (window.appToast) window.appToast.success('Đã gửi yêu cầu xóa tài khoản. Đăng nhập lại trong 30 ngày nếu muốn hủy yêu cầu.'); }, 400);
})();
/* v2.1.0 — Figma: nút XÁC NHẬN OTP ở trạng thái Disabled tới khi đủ 6 số. */
(function () {
  var ok = document.getElementById('otp-confirm'), ds = Array.prototype.slice.call(document.querySelectorAll('.otp-digit'));
  if (!ok || !ds.length) return;
  function sync() { ok.disabled = ds.some(function (d) { return !d.value; }); }
  ds.forEach(function (d) { d.addEventListener('input', sync); d.addEventListener('keyup', sync); });
  new MutationObserver(sync).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
  sync();
})();
