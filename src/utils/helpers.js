let toastTimer = null;

// Moving a window to another screen changes the pixel ratio without a resize event.
export function onPixelRatioChange(callback, signal) {
  window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', function() {
    callback();
    onPixelRatioChange(callback, signal);
  }, { once: true, signal });
}

export function showStatusToast(message) {
  const toast = document.getElementById('status-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-active');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() {
    toast.classList.remove('is-active');
  }, 3200);
}

export function createLabActionElement(lab, compact, label) {
  const hasUrl = Boolean(lab.url && lab.url.trim().length > 0);
  if (hasUrl) {
    const link = document.createElement('a');
    link.href = lab.url.trim();
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'btn btn-primary';
    if (compact) link.style.padding = '10px 18px';
    const span = document.createElement('span');
    span.textContent = label || (compact ? 'Xem Lab' : 'Khám phá Lab');
    // The visible text is the same on every card, so screen readers also get the Lab and the new-tab notice.
    const context = document.createElement('span');
    context.className = 'sr-only';
    context.textContent = ' ' + lab.name + ' — ' + lab.subject + ' (mở trong tab mới)';
    span.appendChild(context);
    link.appendChild(span);
    return link;
  } else {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-disabled-state';
    if (compact) btn.style.padding = '10px 18px';
    btn.setAttribute('aria-label', lab.name + ' (' + lab.subject + '): Chưa cập nhật liên kết');
    btn.textContent = 'Chưa cập nhật liên kết';
    btn.addEventListener('click', function() {
      showStatusToast(lab.name + ' (' + lab.subject + '): Chưa cập nhật liên kết ngoài trong cấu hình.');
    });
    return btn;
  }
}
