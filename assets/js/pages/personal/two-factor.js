// Two-factor authentication screen — prototype interactions.
(function () {
  const sw = document.getElementById('tfaSwitch');
  const config = document.getElementById('tfaConfig');
  const method = document.getElementById('tfaMethod');
  const hint = document.getElementById('tfaMethodHint');
  const disableBtn = document.getElementById('tfaDisable');

  const HINTS = {
    sms: 'A one-time code is sent by SMS to your registered phone.',
    totp: 'Codes come from your authenticator app (Google Authenticator, Authy…).',
  };

  function setEnabled(on) {
    sw.classList.toggle('is-on', on);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    config.classList.toggle('is-collapsed', !on);
  }

  sw.addEventListener('click', () => setEnabled(sw.getAttribute('aria-checked') !== 'true'));

  disableBtn.addEventListener('click', () => setEnabled(false));

  method.querySelectorAll('.segmented-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      method.querySelectorAll('.segmented-item').forEach((b) => {
        b.classList.remove('is-selected');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
      hint.textContent = HINTS[btn.dataset.method] || '';
    });
  });

  const copyBtn = document.getElementById('copyCodes');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const codes = [...document.querySelectorAll('#recoveryGrid li')].map((li) => li.textContent).join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(codes).catch(() => {});
      const label = copyBtn.querySelector('svg')?.nextSibling;
      if (label) { const prev = label.textContent; label.textContent = ' Copied'; setTimeout(() => (label.textContent = prev), 1400); }
    });
  }
})();
