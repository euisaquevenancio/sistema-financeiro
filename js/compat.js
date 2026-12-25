/* Cross-browser controls. No financial information is stored by this module. */
const touchDevice = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || '')) ||
  matchMedia('(pointer: coarse), (any-pointer: coarse)').matches;

// On touch devices, keep the real select, including optgroups and HTML validation.
// Desktop keyboard/mouse users retain the searchable combobox.
const nativeSelectMode = touchDevice || !('PointerEvent' in window) ||
  !('MutationObserver' in window) || !('replaceChildren' in Element.prototype);
document.documentElement.classList.toggle('native-controls', nativeSelectMode);
document.documentElement.classList.toggle('touch-controls', touchDevice);

function readDevicePreference(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}
function writeDevicePreference(key, value) {
  try { localStorage.setItem(key, value); } catch (_) { /* Preferences are optional. */ }
}
function validMonth(value) {
  return typeof value === 'string' && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value);
}
function requestFormSubmit(form) {
  if (typeof form.requestSubmit === 'function') return form.requestSubmit();
  // Unlike form.submit(), a submit button preserves validation and submit listeners.
  const button = document.createElement('button');
  button.type = 'submit';
  button.hidden = true;
  form.append(button);
  try { button.click(); } finally { button.remove(); }
}

const dateFallbackFormats = {
  date: {pattern: '[0-9]{4}-[0-9]{2}-[0-9]{2}', placeholder: 'AAAA-MM-DD', length: 10,
    valid: value => validDate(value)},
  month: {pattern: '[0-9]{4}-(0[1-9]|1[0-2])', placeholder: 'AAAA-MM', length: 7,
    valid: validMonth},
  time: {pattern: '([01][0-9]|2[0-3]):[0-5][0-9]', placeholder: 'HH:MM', length: 5,
    valid: value => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value)}
};
function enhanceDateControls(root) {
  for (const input of root.querySelectorAll('input[type=date],input[type=month],input[type=time]')) {
    const type = input.getAttribute('type');
    if (input.type === type || input.dataset.dateFallback) continue;
    // Firefox and older engines can expose unsupported picker types as text.
    const format = dateFallbackFormats[type];
    input.dataset.dateFallback = type;
    input.placeholder = format.placeholder;
    input.title = 'Informe no formato ' + format.placeholder;
    input.maxLength = format.length;
    input.pattern = format.pattern;
    input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'off');
    const validate = () => {
      const v = input.value;
      const valid = !v || (format.valid(v) && (!input.min || v >= input.min) && (!input.max || v <= input.max));
      input.setCustomValidity(valid ? '' : 'Informe um valor válido no formato ' + format.placeholder + '.');
    };
    input.addEventListener('input', validate);
    input.addEventListener('change', () => {
      validate();
      if (!input.form && !input.validity.valid) input.reportValidity();
    });
    validate();
  }
}

// A visible modal stays scrollable when the on-screen keyboard reduces the viewport.
if (touchDevice && window.visualViewport) {
  const updateViewport = () => {
    if (visualViewport.scale === 1) {
      document.documentElement.style.setProperty('--touch-viewport-height', Math.round(visualViewport.height) + 'px');
    }
  };
  visualViewport.addEventListener('resize', updateViewport);
  window.addEventListener('orientationchange', updateViewport);
  updateViewport();
}
