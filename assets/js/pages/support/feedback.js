  (function () {
    /* Signed-in user (matches Edit profile). Quick-fill autofills these. */
    var USER = { name: 'Homa Đoàn', phone: '0912 000 133' };

    var fbQuick = document.getElementById('fbQuick');
    var fbName = document.getElementById('fbName');
    var fbPhone = document.getElementById('fbPhone');
    var fbNameErr = document.getElementById('fbNameErr');
    var fbPhoneErr = document.getElementById('fbPhoneErr');
    var fbInfo = document.getElementById('fbInfo');
    var fbSubmit = document.getElementById('fbSubmit');
    var fbIssueValue = document.getElementById('fbIssueValue');
    var pickerBackdrop = document.getElementById('pickerBackdrop');
    var issueSheet = document.getElementById('issueSheet');

    /* Toast now uses the shared window.appToast (see user-app.js). */
    function toast(msg, type) { if (window.appToast) window.appToast.show(msg, type); }

    /* Quick-fill: reflects whether both fields currently match the user */
    function syncQuick() {
      var on = fbName.value.trim() === USER.name && fbPhone.value.trim() === USER.phone;
      fbQuick.classList.toggle('is-on', on);
      fbQuick.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    fbQuick.addEventListener('click', function () {
      if (fbQuick.classList.contains('is-on')) {   /* tap again to clear */
        fbName.value = '';
        fbPhone.value = '';
      } else {
        fbName.value = USER.name;
        fbPhone.value = USER.phone;
      }
      syncQuick();
      refresh(false);
    });

    /* Type-of-issue bottom-sheet picker (same pattern as the gender picker) */
    function closeSheets() {
      issueSheet.classList.remove('is-open');
      pickerBackdrop.classList.remove('is-open');
    }
    function openIssueSheet() {
      var current = fbIssueValue.dataset.value;
      issueSheet.querySelectorAll('.pick-option').forEach(function (opt) {
        opt.classList.toggle('is-selected', opt.dataset.value === current);
      });
      issueSheet.classList.add('is-open');
      pickerBackdrop.classList.add('is-open');
    }
    fbIssueValue.addEventListener('click', openIssueSheet);
    fbIssueValue.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIssueSheet(); }
    });
    issueSheet.querySelectorAll('.pick-option').forEach(function (opt) {
      opt.addEventListener('click', function () {
        fbIssueValue.textContent = opt.dataset.label;
        fbIssueValue.dataset.value = opt.dataset.value;
        fbIssueValue.classList.remove('is-placeholder');
        closeSheets();
      });
    });
    issueSheet.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', closeSheets);
    });
    pickerBackdrop.addEventListener('click', closeSheets);

    /* Validation — VN mobile: 0 + 9 digits, or +84 + 9 digits (spaces allowed) */
    function validPhone(v) {
      var d = v.replace(/\s+/g, '');
      return /^(0\d{9}|\+84\d{9})$/.test(d);
    }
    function refresh(showErr) {
      var nameVal = fbName.value.trim();
      var nameOk = nameVal.length > 0;
      var phoneVal = fbPhone.value.trim();
      var phoneOk = validPhone(phoneVal);

      var showName = showErr && !nameOk;
      fbName.classList.toggle('error', showName);
      fbNameErr.hidden = !showName;

      var showPhone = !phoneOk && (showErr || phoneVal.length > 0);
      fbPhone.classList.toggle('error', showPhone);
      fbPhoneErr.hidden = !showPhone;
      fbPhoneErr.textContent = phoneVal.length === 0
        ? 'Please enter your phone number.'
        : 'Please enter a valid phone number.';

      fbSubmit.disabled = !(nameOk && phoneOk);
      return nameOk && phoneOk;
    }
    fbName.addEventListener('input', function () { syncQuick(); refresh(false); });
    fbPhone.addEventListener('input', function () { syncQuick(); refresh(false); });

    function resetFb() {
      fbName.value = '';
      fbPhone.value = '';
      fbInfo.value = '';
      fbIssueValue.textContent = 'Select type of issue';
      fbIssueValue.dataset.value = '';
      fbIssueValue.classList.add('is-placeholder');
      fbName.classList.remove('error');
      fbPhone.classList.remove('error');
      fbNameErr.hidden = true;
      fbPhoneErr.hidden = true;
      fbQuick.classList.remove('is-on');
      fbQuick.setAttribute('aria-pressed', 'false');
      fbSubmit.disabled = true;
    }

    fbSubmit.addEventListener('click', function () {
      if (!refresh(true)) {
        (fbName.value.trim().length === 0 ? fbName : fbPhone).focus();
        return;
      }
      window.appLoading.show('Sending feedback…');
      setTimeout(function () {
        window.appLoading.hide();
        resetFb();
        toast('Thank you! Your feedback has been sent.', 'success');
      }, 1000);
    });
  })();
