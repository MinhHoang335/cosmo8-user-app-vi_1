  (function () {
    var backdrop = document.getElementById('pickerBackdrop');
    var sheets = Array.prototype.slice.call(document.querySelectorAll('.sheet'));

    /* Toast now uses the shared window.appToast (see user-app.js). */
    function toast(msg, type) { if (window.appToast) window.appToast.show(msg, type); }

    /* ── Bottom-sheet pickers (Gender, Province) ── */
    function closeSheets() {
      sheets.forEach(function (s) { s.classList.remove('is-open'); });
      backdrop.classList.remove('is-open');
    }
    function openSheet(sheet) {
      var target = document.getElementById(sheet.dataset.target);
      var current = target ? target.dataset.value : '';
      sheet.querySelectorAll('.pick-option').forEach(function (opt) {
        opt.classList.toggle('is-selected', opt.dataset.value === current);
      });
      sheet.classList.add('is-open');
      backdrop.classList.add('is-open');
    }

    /* Build the 34 provincial-level units of Vietnam (effective 01/07/2025) */
    var PROVINCES = [
      /* 6 municipalities */
      'Hà Nội', 'TP. Hồ Chí Minh', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Huế',
      /* 28 provinces */
      'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên',
      'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa',
      'Lai Châu', 'Lạng Sơn', 'Lào Cai', 'Lâm Đồng', 'Nghệ An', 'Ninh Bình',
      'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
      'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long'
    ];

    function slug(s) {
      return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
              .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    }

    var provList = document.getElementById('provList');
    var provEmpty = document.getElementById('provEmpty');
    var provSearch = document.getElementById('provSearch');
    var CHECK = '<span class="check"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span>';
    PROVINCES.forEach(function (name) {
      var b = document.createElement('button');
      b.className = 'pick-option';
      b.dataset.value = slug(name);
      b.dataset.label = name;
      b.innerHTML = '<span>' + name + '</span>' + CHECK;
      provList.appendChild(b);
    });

    provSearch.addEventListener('input', function () {
      var q = slug(this.value.trim());
      var shown = 0;
      provList.querySelectorAll('.pick-option').forEach(function (opt) {
        var match = slug(opt.dataset.label).indexOf(q) !== -1;
        opt.style.display = match ? '' : 'none';
        if (match) shown++;
      });
      provEmpty.hidden = shown > 0;
    });

    document.getElementById('genderValue').addEventListener('click', function () {
      openSheet(document.getElementById('genderSheet'));
    });
    document.getElementById('provinceValue').addEventListener('click', function () {
      provSearch.value = '';
      provList.querySelectorAll('.pick-option').forEach(function (o) { o.style.display = ''; });
      provEmpty.hidden = true;
      openSheet(document.getElementById('provinceSheet'));
    });

    sheets.forEach(function (sheet) {
      var target = document.getElementById(sheet.dataset.target);
      sheet.querySelectorAll('.pick-option').forEach(function (opt) {
        opt.addEventListener('click', function () {
          if (target) {
            target.textContent = opt.dataset.label;
            target.dataset.value = opt.dataset.value;
            target.classList.remove('is-placeholder');
          }
          closeSheets();
        });
      });
      sheet.querySelectorAll('[data-close]').forEach(function (b) {
        b.addEventListener('click', closeSheets);
      });
    });
    backdrop.addEventListener('click', closeSheets);

    /* ── Date of birth (iOS-style wheel picker) ── */
    var ITEM = 40; /* must match .wheel-item height */
    var dobValue = document.getElementById('dobValue');
    var dobSheet = document.getElementById('dobSheet');
    var wDay = document.getElementById('wheelDay');
    var wMonth = document.getElementById('wheelMonth');
    var wYear = document.getElementById('wheelYear');

    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function range(from, to) { var a = []; for (var i = from; i <= to; i++) a.push(i); return a; }

    function buildWheel(el, values, labelFn) {
      var html = '<div class="wheel-spacer"></div>';
      values.forEach(function (v) {
        html += '<div class="wheel-item" data-value="' + v + '">' + labelFn(v) + '</div>';
      });
      html += '<div class="wheel-spacer"></div>';
      el.innerHTML = html;
    }

    var NOW_YEAR = 2026;
    buildWheel(wDay, range(1, 31), pad2);
    buildWheel(wMonth, range(1, 12), pad2);
    buildWheel(wYear, range(1920, NOW_YEAR), function (y) { return y; });

    function items(el) { return el.querySelectorAll('.wheel-item'); }
    function indexOfValue(el, val) {
      var list = items(el);
      for (var i = 0; i < list.length; i++) {
        if (parseInt(list[i].dataset.value, 10) === val) return i;
      }
      return 0;
    }
    function markCenter(el) {
      var idx = Math.round(el.scrollTop / ITEM);
      items(el).forEach(function (it, i) { it.classList.toggle('is-center', i === idx); });
    }
    function readWheel(el) {
      var list = items(el);
      var idx = Math.max(0, Math.min(list.length - 1, Math.round(el.scrollTop / ITEM)));
      return parseInt(list[idx].dataset.value, 10);
    }

    /* Highlight the centered item while scrolling */
    [wDay, wMonth, wYear].forEach(function (el) {
      var raf;
      el.addEventListener('scroll', function () {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { markCenter(el); });
      }, { passive: true });
    });

    function openDob() {
      var p = (dobValue.value || '16/01/2001').split('/'); /* dd/mm/yyyy */
      var d = parseInt(p[0], 10) || 1;
      var m = parseInt(p[1], 10) || 1;
      var y = parseInt(p[2], 10) || 2000;
      dobSheet.classList.add('is-open');
      backdrop.classList.add('is-open');
      requestAnimationFrame(function () {
        wDay.scrollTop = indexOfValue(wDay, d) * ITEM;
        wMonth.scrollTop = indexOfValue(wMonth, m) * ITEM;
        wYear.scrollTop = indexOfValue(wYear, y) * ITEM;
        markCenter(wDay); markCenter(wMonth); markCenter(wYear);
      });
    }
    dobValue.addEventListener('click', openDob);

    document.getElementById('dobDone').addEventListener('click', function () {
      dobValue.value = pad2(readWheel(wDay)) + '/' + pad2(readWheel(wMonth)) + '/' + readWheel(wYear);
      closeSheets();
    });

    /* ── Profile persistence (prototype adapter; replace with Profile API) ── */
    var PROFILE_KEY = 'cosmo8-profile';
    var pendingAvatar = '';
    /* BR-07 PS23g — tài khoản giữ ĐÚNG MỘT địa chỉ email, và nó luôn đã xác minh.
       `pendingEmail` dưới đây là biến của PHIÊN, KHÔNG phải một ô thứ hai trong dữ
       liệu: nó không được lưu ở đâu, và rời màn là mất. Chỉ `verifiedEmail` được ghi,
       và chỉ ghi sau khi nhập đúng OTP. */
    var verifiedEmail = '';
    var pendingEmail = '';

    function loadProfile() {
      try { return JSON.parse(window.localStorage.getItem(PROFILE_KEY)); }
      catch (e) { return null; }
    }

    function saveProfileState(profile) {
      try { window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); return true; }
      catch (e) { return false; }
    }

    /* ── Change avatar ── */
    var avatarBtn = document.getElementById('avatarBtn');
    var avatarInput = document.getElementById('avatarInput');
    var avatarCircle = document.querySelector('.ep-avatar');
    avatarBtn.addEventListener('click', function () { avatarInput.click(); });
    avatarInput.addEventListener('change', function () {
      var file = avatarInput.files && avatarInput.files[0];
      if (!file) return;
      if (file.size > 1500000) {
        toast('Choose an image smaller than 1.5 MB', 'error');
        avatarInput.value = '';
        return;
      }
      var reader = new FileReader();
      reader.addEventListener('load', function () {
        pendingAvatar = String(reader.result || '');
        avatarCircle.style.backgroundImage = 'url("' + pendingAvatar + '")';
        avatarCircle.style.backgroundSize = 'cover';
        avatarCircle.style.backgroundPosition = 'center';
        avatarCircle.textContent = '';
        toast('Avatar updated', 'success');
      });
      reader.readAsDataURL(file);
    });

    /* ── Verify links ── */
    document.getElementById('phoneVerify').addEventListener('click', function (e) {
      e.preventDefault(); toast('Phone number already verified', 'info');
    });
    /* ── Xác minh email (BR-07 PS23) ──
       Trước đây bấm một cái là "Verified" ngay — sai bản chất: email là chuỗi
       khách tự gõ, phải chứng minh mình nhận được thư ở hộp đó. Nay mở sheet
       nhập mã 6 số như OTP. */
    var evSheet = document.getElementById('emailVerifySheet');
    var evBackdrop = document.getElementById('emailVerifyBackdrop');
    var evDigits = [].slice.call(evSheet.querySelectorAll('.otp-digit'));
    var evErr = document.getElementById('evErr');
    var EV_DEMO = '123456';

    function evOpen() {
      var mail = document.getElementById('emailInput').value.trim();
      if (!mail) { toast('Nhập email trước đã', 'info'); return; }
      document.getElementById('evEmail').textContent = mail;
      evDigits.forEach(function (d) { d.value = ''; });
      evErr.hidden = true;
      evSheet.classList.add('is-open'); evSheet.setAttribute('aria-hidden', 'false');
      evBackdrop.classList.add('is-open');
      setTimeout(function () { evDigits[0].focus(); }, 100);
    }
    function evClose() {
      evSheet.classList.remove('is-open'); evSheet.setAttribute('aria-hidden', 'true');
      evBackdrop.classList.remove('is-open');
    }
    /* ⭐ LƯU TRƯỚC — XÁC MINH SAU (BR-07 PS23, chốt PM 2026-09-11, supersede khuôn
       "nút đổi vai" 2026-08-17). Nút chính LUÔN là "Save changes"; nó chỉ bật khi form
       có thay đổi thật (PS5). Bấm Lưu là lưu ngay, rồi mới gửi mã xác minh.
       Cổng chặn không nằm ở nút Lưu mà nằm ở mọi nơi TIÊU THỤ email: địa chỉ đang chờ
       không đăng nhập được, không nhận mã khôi phục được (BR-02 AU39/AU41). */

    var RESEND_WAIT = 120;   /* 2 phút giữa hai lần gửi — BR-02 AU38 */
    var resendTimer = null;

    /* Ba trạng thái của ô email (PS23c). Trạng thái 2 là TẠM TRONG PHIÊN — PS23g:
       nó xuất hiện từ lúc gõ khác đi tới lúc nhập đúng mã, và biến mất khi rời màn.
         1. trống          → không nhãn, không hàng gửi lại
         2. chưa xác nhận  → nhãn "Not verified" + hàng nhập mã / gửi lại + đếm ngược
         3. đã xác minh    → nhãn "Verified" */
    function paintEmailState() {
      var label = document.getElementById('emailVerify');
      var row = document.getElementById('emailResend');
      var typed = document.getElementById('emailInput').value.trim();

      if (!typed) {                                   /* 1 */
        label.hidden = true;
        row.hidden = true;
        return;
      }
      if (typed && typed === verifiedEmail) {         /* 3 */
        label.hidden = false;
        label.textContent = 'Verified';
        label.classList.remove('ep-notverify');
        label.classList.add('ep-verify');
        row.hidden = true;
        return;
      }
      label.hidden = false;                           /* 2 */
      label.textContent = 'Not verified';
      label.classList.remove('ep-verify');
      label.classList.add('ep-notverify');
      /* Hàng gửi lại chỉ có nghĩa sau khi đã bấm Lưu — trước đó chưa có thư nào được gửi. */
      row.hidden = (typed !== pendingEmail);
    }

    function stopResendCountdown() {
      if (resendTimer) { clearInterval(resendTimer); resendTimer = null; }
      document.getElementById('emailResendAgain').disabled = false;
      document.getElementById('emailResendWait').hidden = true;
    }

    function startResendCountdown() {
      var again = document.getElementById('emailResendAgain');
      var wait = document.getElementById('emailResendWait');
      var left = RESEND_WAIT;
      again.disabled = true;
      wait.hidden = false;
      wait.textContent = 'in ' + left + 's';
      if (resendTimer) clearInterval(resendTimer);
      resendTimer = window.setInterval(function () {
        left -= 1;
        if (left <= 0) { stopResendCountdown(); return; }
        wait.textContent = 'in ' + left + 's';
      }, 1000);
    }

    /* Gửi thư mang mã 6 số. Prototype chỉ mô phỏng; mã sống 5 phút (BR-02 §Bảng số liệu). */
    function sendVerifyMail(address) {
      pendingEmail = address;
      paintEmailState();
      startResendCountdown();
      toast('Verification code sent to ' + address, 'success');
    }

    function markVerified() {
      verifiedEmail = pendingEmail || document.getElementById('emailInput').value.trim();
      pendingEmail = '';
      stopResendCountdown();
      /* Xác minh xong thì địa chỉ mới THAY CHỖ địa chỉ cũ — ghi lại ngay, đừng chờ
         khách bấm Lưu lần nữa: mã đã chứng minh họ nhận được thư ở hộp đó. */
      var stored = loadProfile() || {};
      stored.email = verifiedEmail;
      stored.emailVerified = true;
      saveProfileState(stored);
      paintEmailState();
      paintSaveBtn();
    }

    document.getElementById('emailResendBtn').addEventListener('click', function () { evOpen(); });
    document.getElementById('emailResendAgain').addEventListener('click', function () {
      if (this.disabled) return;
      sendVerifyMail(document.getElementById('emailInput').value.trim());
    });
    document.getElementById('evClose').addEventListener('click', evClose);
    evBackdrop.addEventListener('click', evClose);
    document.getElementById('evDemo').addEventListener('click', function () {
      EV_DEMO.split('').forEach(function (c, i) { if (evDigits[i]) evDigits[i].value = c; });
      evErr.hidden = true;
      evDigits[evDigits.length - 1].focus();
    });
    evDigits.forEach(function (d, i, all) {
      d.addEventListener('input', function (e) {
        evErr.hidden = true;
        if (e.target.value && i < all.length - 1) all[i + 1].focus();
      });
      d.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !e.target.value && i > 0) all[i - 1].focus();
      });
    });
    document.getElementById('evConfirm').addEventListener('click', function () {
      var code = evDigits.map(function (d) { return d.value.trim(); }).join('');
      if (code !== EV_DEMO) {
        evErr.hidden = false;
        evDigits.forEach(function (d) { d.value = ''; });
        evDigits[0].focus();
        return;
      }
      evClose();
      markVerified();
      toast('Email đã được xác minh.', 'success');
    });

    var lastNameInput = document.getElementById('lastNameInput');
    var firstNameInput = document.getElementById('firstNameInput');
    var emailInput = document.getElementById('emailInput');
    var genderEl = document.getElementById('genderValue');
    var provinceEl = document.getElementById('provinceValue');
    var emailVerify = document.getElementById('emailVerify');

    /* Hydrate fields from a previously saved profile (overrides HTML defaults).
       Pickers read state from dataset.value / input.value, so setting those
       keeps the sheets (gender, province) and DOB wheel in sync. */
    (function hydrate() {
      var p = loadProfile();
      if (!p) return;
      /* Hồ sơ lưu trước 2026-08-17 chỉ có một chuỗi `name`. Tách tạm theo khoảng
         trắng CUỐI (họ trước, tên sau — kiểu Việt) để không mất dữ liệu cũ; từ
         lần lưu này trở đi ghi thẳng last_name/first_name, không tách nữa. */
      if (p.lastName || p.firstName) {
        if (p.lastName) lastNameInput.value = p.lastName;
        if (p.firstName) firstNameInput.value = p.firstName;
      } else if (p.name) {
        var parts = p.name.trim().split(/\s+/);
        firstNameInput.value = parts.length > 1 ? parts.pop() : p.name.trim();
        lastNameInput.value = parts.join(' ');
      }
      /* Chỉ nạp địa chỉ ĐÃ XÁC MINH — PS23g. Địa chỉ đang chờ CHỈ sống trong phiên
         đang gõ và không được lưu ở đâu cả, nên thoát màn rồi mở lại là thấy địa chỉ
         CŨ. Đây là toàn bộ cơ chế: một ô email, và nó luôn đã xác minh. */
      if (p.email && p.emailVerified) {
        verifiedEmail = p.email;
        emailInput.value = p.email;
      }
      if (p.avatar) {
        pendingAvatar = p.avatar;
        avatarCircle.style.backgroundImage = 'url("' + p.avatar + '")';
        avatarCircle.style.backgroundSize = 'cover';
        avatarCircle.style.backgroundPosition = 'center';
        avatarCircle.textContent = '';
      }
      if (p.gender) {
        genderEl.dataset.value = p.gender;
        genderEl.textContent = p.genderLabel || p.gender;
        genderEl.classList.remove('is-placeholder');
      }
      if (p.dob) dobValue.value = p.dob;
      if (p.province) {
        provinceEl.dataset.value = p.province;
        provinceEl.textContent = p.provinceLabel || p.province;
        provinceEl.classList.remove('is-placeholder');
      }
    })();

    /* Gõ lại địa chỉ → rời khỏi trạng thái "đã xác minh" trên màn. Địa chỉ CŨ vẫn là
       địa chỉ duy nhất của tài khoản cho tới khi địa chỉ mới nhập đúng OTP (PS23g) —
       màn chỉ thôi gắn nhãn Verified cho chuỗi đang gõ. */
    emailInput.addEventListener('input', function () {
      if (emailInput.value.trim() !== pendingEmail) stopResendCountdown();
      paintEmailState();
      paintSaveBtn();
    });

    /* ── Save ── */
    function snapshot() {
      return JSON.stringify([
        lastNameInput.value.trim(), firstNameInput.value.trim(), emailInput.value.trim(),
        genderEl.dataset.value || '', dobValue.value, provinceEl.dataset.value || '', pendingAvatar
      ]);
    }
    var savedSnapshot = snapshot();
    function isDirty() { return snapshot() !== savedSnapshot; }

    /* PS5 — nút Lưu chỉ bật khi có thay đổi thật. Bấm Lưu trên một form y nguyên thì
       không có gì để lưu, và sẽ gửi lại một lá thư xác minh vô cớ (PS23d). */
    function paintSaveBtn() {
      var btn = document.getElementById('saveBtn');
      btn.textContent = 'Save changes';
      btn.dataset.mode = 'save';
      btn.disabled = !isDirty();
    }

    /* Mọi thứ đổi được trên form đều phải sơn lại nút — pickers ghi thẳng vào dataset
       nên chúng không bắn 'input'. */
    ['change', 'input', 'click'].forEach(function (evt) {
      document.addEventListener(evt, function () { window.setTimeout(paintSaveBtn, 0); }, true);
    });

    paintEmailState();
    paintSaveBtn();

    document.getElementById('saveBtn').addEventListener('click', function () {
      if (this.disabled) return;

      var previous = loadProfile() || {};
      var profile = {
        lastName: lastNameInput.value.trim(),
        firstName: firstNameInput.value.trim(),
        /* `name` giữ lại dạng ghép vì các màn khác (hub, thẻ member) đang đọc trường này */
        name: (lastNameInput.value.trim() + ' ' + firstNameInput.value.trim()).trim(),
        email: emailInput.value.trim() === verifiedEmail ? verifiedEmail : (previous.email || ''),
        emailVerified: !!(previous.emailVerified && (previous.email || '') === (verifiedEmail || '')),
        avatar: pendingAvatar || previous.avatar || '',
        gender: genderEl.dataset.value || '',
        genderLabel: genderEl.classList.contains('is-placeholder') ? '' : genderEl.textContent.trim(),
        dob: dobValue.value,
        province: provinceEl.dataset.value || '',
        provinceLabel: provinceEl.classList.contains('is-placeholder') ? '' : provinceEl.textContent.trim()
      };
      if (!saveProfileState(profile)) {
        toast('Unable to save profile on this device', 'error');
        return;
      }
      savedSnapshot = snapshot();
      paintSaveBtn();

      /* Địa chỉ vừa gõ khác địa chỉ đã xác minh ⇒ lưu xong thì GỬI MÃ và ở lại màn để
         khách nhập luôn (PS23). Đóng sheet thì ô email nằm ở trạng thái "chưa xác nhận"
         kèm đường gửi lại — không mất dấu. */
      var typed = emailInput.value.trim();
      if (typed && typed !== verifiedEmail) {
        window.appToast.flash('Profile saved', 'success');
        sendVerifyMail(typed);
        evOpen();
        return;
      }

      window.appLoading.show('Saving…');
      window.appToast.flash('Profile saved', 'success');
      setTimeout(function () { window.location.href = './account-info.html'; }, 1000);
    });

    /* ── Rời màn khi form còn dở (BR-07 PS5, chốt PM 2026-09-11) ── */
    var leaveSheet = document.getElementById('leaveSheet');
    var leaveBackdrop = document.getElementById('leaveBackdrop');
    var leaveHref = '';

    function leaveOpen(href) {
      leaveHref = href;
      leaveSheet.classList.add('is-open');
      leaveSheet.setAttribute('aria-hidden', 'false');
      leaveBackdrop.classList.add('is-open');
    }
    function leaveClose() {
      leaveSheet.classList.remove('is-open');
      leaveSheet.setAttribute('aria-hidden', 'true');
      leaveBackdrop.classList.remove('is-open');
    }
    document.getElementById('leaveStay').addEventListener('click', leaveClose);
    leaveBackdrop.addEventListener('click', leaveClose);
    document.getElementById('leaveGo').addEventListener('click', function () {
      leaveClose();
      window.location.href = leaveHref || './account-info.html';
    });

    var backLink = document.querySelector('a[aria-label="Go back"]');
    if (backLink) {
      backLink.addEventListener('click', function (e) {
        if (!isDirty()) return;
        e.preventDefault();
        leaveOpen(backLink.getAttribute('href'));
      });
    }
  })();
