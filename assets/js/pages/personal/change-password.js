  (function () {
    var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    var DEMO_CURRENT = 'cosmo1234';

    /* ── Show/hide password (icon swaps between eye and eye-off) ── */
    Array.prototype.slice.call(document.querySelectorAll('.toggle-pw')).forEach(function (btn) {
      btn.innerHTML = EYE;
      btn.addEventListener('click', function () {
        var input = document.getElementById(btn.dataset.toggle);
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? EYE_OFF : EYE;
        btn.classList.toggle('is-on', show);
        btn.setAttribute('aria-pressed', show ? 'true' : 'false');
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
    });

    var cur = document.getElementById('cur-pw');
    var pw = document.getElementById('new-pw');
    var confirm = document.getElementById('confirm-pw');
    var curErr = document.getElementById('cur-error');
    var confirmErr = document.getElementById('confirm-error');
    var saveBtn = document.getElementById('savePwBtn');
    var liLen = document.querySelector('[data-req="len"]');
    var liUpper = document.querySelector('[data-req="upper"]');
    var liNumber = document.querySelector('[data-req="number"]');
    var liSpecial = document.querySelector('[data-req="special"]');

    /* ── Live validation: requirement checklist + match + button state ── */
    function validate() {
      var v = pw.value;
      var metLen = v.length >= 8;
      var metUpper = /[A-Z]/.test(v);
      var metNumber = /[0-9]/.test(v);
      var metSpecial = /[^A-Za-z0-9]/.test(v);
      liLen.classList.toggle('is-met', metLen);
      liUpper.classList.toggle('is-met', metUpper);
      liNumber.classList.toggle('is-met', metNumber);
      liSpecial.classList.toggle('is-met', metSpecial);
      var newOk = metLen && metUpper && metNumber && metSpecial;

      pw.classList.toggle('success', newOk);
      pw.classList.toggle('error', v.length > 0 && !newOk);

      var confirmOk = confirm.value.length > 0 && confirm.value === pw.value;
      var mismatch = confirm.value.length > 0 && confirm.value !== pw.value;
      confirm.classList.toggle('success', confirmOk);
      confirm.classList.toggle('error', mismatch);
      confirmErr.hidden = !mismatch;

      var curOk = cur.value.length > 0;
      saveBtn.disabled = !(curOk && newOk && confirmOk);
      return curOk && newOk && confirmOk;
    }

    cur.addEventListener('input', function () {
      cur.classList.remove('error');
      curErr.hidden = true;
      validate();
    });
    pw.addEventListener('input', validate);
    confirm.addEventListener('input', validate);

    /* ── Submit → loading → simulate server check on current password ── */
    saveBtn.addEventListener('click', function () {
      if (!validate()) return;
      window.appLoading.show('Updating password…');
      setTimeout(function () {
        if (cur.value !== DEMO_CURRENT) {
          window.appLoading.hide();
          cur.classList.add('error');
          curErr.hidden = false;
          saveBtn.disabled = true;
          cur.focus();
          return;
        }
        window.appToast.flash('Password updated', 'success');
        window.location.href = './settings.html?back';
      }, 1000);
    });
  })();
