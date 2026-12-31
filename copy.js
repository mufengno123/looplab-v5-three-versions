'use strict';
async function copyPublicLink(button, url) {
  const success = () => {
    const original = button.dataset.label ||= button.textContent;
    button.textContent = 'Link copied ✓';
    clearTimeout(button.restore);
    button.restore = setTimeout(() => button.textContent = original, 2000);
  };
  try {
    await navigator.clipboard.writeText(url);
    success();
  } catch {
    const fallback = document.getElementById('copyFallback');
    (button.closest('dialog') || document.body).append(fallback);
    fallback.hidden = false;
    const input = fallback.querySelector('input');
    input.value = url;
    input.select();
    fallback.querySelector('button').onclick = () => { fallback.hidden = true; button.focus(); };
    if (document.execCommand('copy')) {
      fallback.hidden = true;
      success();
      button.focus();
    }
  }
}
document.querySelectorAll('[data-copy="guide"]').forEach(button => {
  button.onclick = () => copyPublicLink(button, new URL('pilot-guide.html', location.href).href);
});
