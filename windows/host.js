// Embedded by the Windows host. Keep the current React tree when resizing,
// so the learner's in-progress expression and undo history stay intact.
(() => {
  const shell = document.querySelector('.shell')
  const actions = document.querySelector('.actions')
  if (!shell || !actions) throw Error('Arayüz hazır değil.')
  const host = window.chrome.webview
  const style = document.createElement('style')
  style.textContent = `
    .actions .popup-action, .actions .full-action { display: none }
    .actions .pin-window {
      gap: 7px; font-size: 12px; font-weight: 570;
      width: auto; padding: 0 8px; height: 32px;
    }
    .actions .pin-window svg { width: 16px; height: 16px; }
    .actions .pin-window[aria-pressed="true"] {
      color: var(--lime); background: #afff3814;
    }
    @media (max-width: 344px) { .actions .pin-window span { display: none } }
  `
  document.head.append(style)
  const pin = document.createElement('button')
  pin.type = 'button'
  pin.title = 'Pencereyi her zaman üstte tut'
  pin.setAttribute('aria-label', pin.title)
  pin.className = 'icon pin-window'
  pin.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10M8 3v7l-4 5v1h16v-1l-4-5V3M12 16v6"/></svg><span>Üstte tut</span>'
  pin.setAttribute('aria-pressed', String(PIN_INITIAL))
  pin.onclick = () => {
    const enabled = pin.getAttribute('aria-pressed') !== 'true'
    pin.setAttribute('aria-pressed', String(enabled))
    host.postMessage(enabled ? 'pin' : 'unpin')
  }
  actions.prepend(pin)
  new MutationObserver(() => host.postMessage(shell.classList.contains('mini') ? 'mini' : 'full'))
    .observe(shell, { attributes: true, attributeFilter: ['class'] })
  return true
})()
