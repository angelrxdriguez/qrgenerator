'use strict';

/* ============================================================
   QR Studio — generador de códigos QR personalizados
   Vanilla JS + qr-code-styling (vendorizada en ./lib)
   ============================================================ */

const $ = (id) => document.getElementById(id);

const PREVIEW_SIZE = 600;          // resolución interna de la vista previa
const PLACEHOLDER_URL = 'https://tu-web.com';

/* ---------------- estado global ---------------- */

const state = {
  data: '',
  color: '#1D4ED8',
  gradientOn: false,
  color2: '#0284C7',
  gradType: 'linear',
  gradRotation: 45,
  bg: '#FFFFFF',
  transparent: false,
  cornersCustom: false,
  cornerColor: '#0F172A',
  dotType: 'rounded',
  cornerSquareType: 'extra-rounded',
  cornerDotType: 'dot',
  marginPct: 6,
  logo: null,
  logoName: '',
  logoSize: 0.30,
  logoMargin: 8,
  hideDots: true,
  format: 'png',
  size: 1024,
  ec: 'M',
};

/* ---------------- utilidades de color ---------------- */

function normalizeHex(raw) {
  let s = String(raw || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return '#' + s.toUpperCase();
}

function hexToRgb(hex) {
  const h = normalizeHex(hex) || '#000000';
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function rgbToHex(r, g, b) {
  const p = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return ('#' + p(r) + p(g) + p(b)).toUpperCase();
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/* ---------------- componente: selector de color ---------------- */

function createColorControl(mount, { value, presets = [], label = 'color', onChange }) {
  const root = document.createElement('div');
  root.className = 'color-ctrl';
  root.innerHTML = `
    <div class="color-main">
      <label class="swatch" title="Abrir selector de color">
        <input type="color" aria-label="Selector visual de ${label}">
        <span class="swatch-chip"></span>
      </label>
      <div class="color-fields">
        <div class="hex-wrap" data-panel="hex">
          <span class="hash mono">#</span>
          <input class="hex-input" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${label} en hexadecimal">
        </div>
        <div class="rgb-wrap hidden" data-panel="rgb">
          <label class="rgb-cell"><span>R</span><input type="number" min="0" max="255" class="rgb-r" aria-label="${label}: rojo"></label>
          <label class="rgb-cell"><span>G</span><input type="number" min="0" max="255" class="rgb-g" aria-label="${label}: verde"></label>
          <label class="rgb-cell"><span>B</span><input type="number" min="0" max="255" class="rgb-b" aria-label="${label}: azul"></label>
        </div>
      </div>
      <div class="mode-toggle">
        <button type="button" class="mode-btn is-active" data-mode="hex">HEX</button>
        <button type="button" class="mode-btn" data-mode="rgb">RGB</button>
      </div>
    </div>
    ${presets.length ? `<div class="presets">${presets
      .map((p) => `<button type="button" class="preset" data-color="${p}" style="--c:${p}" title="${p}" aria-label="Usar el color ${p}"></button>`)
      .join('')}</div>` : ''}
  `;
  mount.appendChild(root);

  const q = (s) => root.querySelector(s);
  const native = q('input[type="color"]');
  const chip = q('.swatch-chip');
  const hexWrap = q('.hex-wrap');
  const hexInput = q('.hex-input');
  const rgbWrap = q('.rgb-wrap');
  const rIn = q('.rgb-r');
  const gIn = q('.rgb-g');
  const bIn = q('.rgb-b');

  let current = normalizeHex(value) || '#000000';

  function paint(skip) {
    chip.style.background = current;
    if (skip !== 'native') native.value = current;
    if (skip !== 'hex') hexInput.value = current.slice(1);
    if (skip !== 'rgb') {
      const { r, g, b } = hexToRgb(current);
      rIn.value = r; gIn.value = g; bIn.value = b;
    }
    hexWrap.classList.remove('invalid');
    root.querySelectorAll('.preset').forEach((p) =>
      p.classList.toggle('is-active', normalizeHex(p.dataset.color) === current)
    );
  }

  function commit(hex, skip) {
    current = hex;
    paint(skip);
    onChange(current);
  }

  native.addEventListener('input', () => commit(native.value.toUpperCase(), 'native'));

  hexInput.addEventListener('input', () => {
    const parsed = normalizeHex(hexInput.value);
    if (parsed) commit(parsed, 'hex');
    else hexWrap.classList.add('invalid');
  });
  hexInput.addEventListener('blur', () => paint()); // restaura el último valor válido

  [rIn, gIn, bIn].forEach((inp) =>
    inp.addEventListener('input', () => {
      const vals = [rIn.value, gIn.value, bIn.value];
      if (vals.some((v) => String(v).trim() === '')) return; // espera a que estén los tres
      commit(rgbToHex(+vals[0], +vals[1], +vals[2]), 'rgb');
    })
  );

  root.querySelectorAll('.mode-btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      root.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      hexWrap.classList.toggle('hidden', btn.dataset.mode !== 'hex');
      rgbWrap.classList.toggle('hidden', btn.dataset.mode !== 'rgb');
    })
  );

  root.querySelectorAll('.preset').forEach((p) =>
    p.addEventListener('click', () => commit(normalizeHex(p.dataset.color), null))
  );

  paint();

  return {
    root,
    get value() { return current; },
    set(hex) {
      const h = normalizeHex(hex);
      if (h) { current = h; paint(); }
    },
  };
}

/* ---------------- construcción de opciones del QR ---------------- */

function currentData() {
  return state.data.trim() || PLACEHOLDER_URL;
}

function effectiveEC() {
  return state.logo ? 'H' : state.ec;
}

// Relleno de los puntos: color plano o degradado.
// Las claves no usadas van explícitamente a undefined para que
// qr-code-styling las limpie al hacer update() (su merge es profundo).
function fillFor() {
  if (state.gradientOn) {
    return {
      color: undefined,
      gradient: {
        type: state.gradType,
        rotation: (state.gradRotation * Math.PI) / 180,
        colorStops: [
          { offset: 0, color: state.color },
          { offset: 1, color: state.color2 },
        ],
      },
    };
  }
  return { color: state.color, gradient: undefined };
}

function cornerFill() {
  if (state.cornersCustom) return { color: state.cornerColor, gradient: undefined };
  return fillFor();
}

function buildOptions(size, type, { forceOpaque = false } = {}) {
  const scale = size / PREVIEW_SIZE;
  const bgColor = state.transparent
    ? (forceOpaque ? '#FFFFFF' : 'rgba(255,255,255,0)')
    : state.bg;

  return {
    width: size,
    height: size,
    type,
    data: currentData(),
    image: state.logo || undefined,
    margin: Math.round((size * state.marginPct) / 100),
    qrOptions: { errorCorrectionLevel: effectiveEC() },
    imageOptions: {
      hideBackgroundDots: state.hideDots,
      imageSize: state.logoSize,
      margin: Math.round(state.logoMargin * scale),
      crossOrigin: 'anonymous',
    },
    dotsOptions: { type: state.dotType, ...fillFor() },
    backgroundOptions: { color: bgColor },
    cornersSquareOptions: { type: state.cornerSquareType, ...cornerFill() },
    cornersDotOptions: { type: state.cornerDotType, ...cornerFill() },
  };
}

/* ---------------- instancia principal y render ---------------- */

if (typeof QRCodeStyling === 'undefined') {
  $('qrStage').innerHTML =
    '<p style="padding:30px;text-align:center;color:#B91C1C;font-size:13px">No se pudo cargar la librería de QR (lib/qr-code-styling.js).</p>';
  throw new Error('QRCodeStyling no disponible');
}

const qr = new QRCodeStyling(buildOptions(PREVIEW_SIZE, 'canvas'));
qr.append($('qrTarget'));

let rafId = 0;
function scheduleRender() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    render();
  });
}

let hadRenderError = false;
function render() {
  try {
    qr.update(buildOptions(PREVIEW_SIZE, 'canvas'));
    hadRenderError = false;
  } catch (e) {
    if (!hadRenderError) toast('El contenido es demasiado largo para un QR', 'err');
    hadRenderError = true;
  }
  $('exampleTag').classList.toggle('hidden', state.data.trim().length > 0);
  $('qrTarget').classList.toggle('is-transparent', state.transparent);
  $('previewMeta').textContent =
    `${state.size} × ${state.size} px · ${state.format.toUpperCase()} · corrección ${effectiveEC()}`;
  $('downloadLabel').textContent =
    `Descargar ${state.format.toUpperCase()} · ${state.size} px`;
  updateHints();
}

/* ---------------- avisos de escaneabilidad ---------------- */

const ICON_WARN =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.4 0 .77.21.97.56l6.7 11.6c.4.7-.1 1.59-.92 1.59H1.25c-.81 0-1.32-.88-.92-1.58L7.03 2.06c.2-.35.57-.56.97-.56Zm0 4.2c-.44 0-.8.36-.8.8v3.2a.8.8 0 0 0 1.6 0V6.5c0-.44-.36-.8-.8-.8Zm0 6.3a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z" fill="currentColor"/></svg>';
const ICON_INFO =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 3.1a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Zm-.8 3.3h1.6v4.5H7.2V7.4Z" fill="currentColor"/></svg>';

function updateHints() {
  const msgs = [];
  const bgHex = state.transparent ? '#FFFFFF' : state.bg;
  const fgs = state.gradientOn ? [state.color, state.color2] : [state.color];

  const minContrast = Math.min(...fgs.map((c) => contrast(c, bgHex)));
  if (minContrast < 2.5) {
    msgs.push({ kind: 'warn', text: 'Contraste muy bajo entre el QR y el fondo: muchos lectores fallarán. Oscurece el color o aclara el fondo.' });
  } else if (minContrast < 3.5) {
    msgs.push({ kind: 'info', text: 'Contraste justo: pruébalo con la cámara del móvil antes de imprimirlo.' });
  }

  const avgFgLum = fgs.reduce((s, c) => s + luminance(c), 0) / fgs.length;
  if (avgFgLum > luminance(bgHex)) {
    msgs.push({ kind: 'info', text: 'QR claro sobre fondo oscuro: algunos lectores antiguos no leen colores invertidos.' });
  }

  if (currentData().length > 800) {
    msgs.push({ kind: 'warn', text: 'Contenido muy largo: el QR será muy denso y difícil de escanear. Acorta la URL si puedes.' });
  }

  if (state.logo && state.logoSize > 0.36) {
    msgs.push({ kind: 'info', text: 'Logo grande: haz una prueba de escaneo. Recomendado ≤ 35%.' });
  }

  $('hints').innerHTML = msgs
    .map((m) => `<p class="hint hint-${m.kind}">${m.kind === 'warn' ? ICON_WARN : ICON_INFO}<span>${m.text}</span></p>`)
    .join('');
}

/* ---------------- exportar: descarga y copia ---------------- */

function fileName() {
  let host = '';
  try { host = new URL(currentData()).hostname.replace(/^www\./, ''); } catch (e) { /* no es URL */ }
  const slug = (host || 'codigo').replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `qr-${slug || 'codigo'}-${state.size}px`;
}

// Crea una instancia oculta a la resolución de exportación.
function withExportInstance(type, opts, fn) {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden;';
  document.body.appendChild(holder);
  const inst = new QRCodeStyling(opts);
  inst.append(holder);
  return Promise.resolve()
    .then(() => fn(inst))
    .finally(() => holder.remove());
}

async function downloadQR() {
  const btn = $('btnDownload');
  btn.disabled = true;
  try {
    const type = state.format === 'svg' ? 'svg' : 'canvas';
    const opts = buildOptions(state.size, type, { forceOpaque: state.format === 'jpeg' });
    await withExportInstance(type, opts, (inst) =>
      inst.download({ name: fileName(), extension: state.format })
    );
    toast(`Descargando ${fileName()}.${state.format}`);
  } catch (e) {
    console.error(e);
    toast('No se pudo generar la descarga', 'err');
  } finally {
    btn.disabled = false;
  }
}

async function copyPNG() {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    toast('Tu navegador no permite copiar imágenes al portapapeles', 'err');
    return;
  }
  try {
    const opts = buildOptions(state.size, 'canvas');
    await withExportInstance('canvas', opts, (inst) => {
      // Se pasa la promesa directamente para no perder el gesto de usuario (Safari)
      const blobPromise = inst.getRawData('png').then((b) => {
        if (!b) throw new Error('sin datos');
        return b;
      });
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
    });
    toast('QR copiado al portapapeles');
  } catch (e) {
    console.error(e);
    toast('No se pudo copiar la imagen', 'err');
  }
}

/* ---------------- logo central ---------------- */

function loadLogo(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('El archivo debe ser una imagen (PNG, JPG, SVG…)', 'err');
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    toast('Imagen demasiado grande (máximo 8 MB)', 'err');
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    // Se reescala a 512px máx. conservando transparencia: QR ágil y SVG ligero
    const MAX = 512;
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (!w || !h) { w = MAX; h = MAX; } // SVG sin dimensiones declaradas
    const ratio = Math.min(1, MAX / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * ratio));
    const ch = Math.max(1, Math.round(h * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
    URL.revokeObjectURL(url);

    state.logo = canvas.toDataURL('image/png');
    state.logoName = file.name;
    $('logoInfo').textContent = `${cw} × ${ch} px · corrección H activada`;
    syncLogoUI();
    scheduleRender();
    toast('Logo añadido');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('No se pudo leer la imagen', 'err');
  };
  img.src = url;
}

let ecSeg; // se asigna en el cableado de controles

function syncLogoUI() {
  const has = !!state.logo;
  $('dropzone').classList.toggle('hidden', has);
  $('logoLoaded').classList.toggle('hidden', !has);
  $('logoControls').classList.toggle('is-disabled', !has);
  $('logoControls').querySelectorAll('input').forEach((i) => { i.disabled = !has; });
  $('ecAuto').classList.toggle('hidden', !has);
  ecSeg.buttons.forEach((b) => { b.disabled = has && b.dataset.value !== 'H'; });
  ecSeg.set(has ? 'H' : state.ec);
  if (has) {
    $('logoThumb').src = state.logo;
    $('logoName').textContent = state.logoName;
  }
}

/* ---------------- helpers de controles ---------------- */

function bindSegment(container, initial, onPick) {
  const buttons = [...container.querySelectorAll('button')];
  const set = (v) =>
    buttons.forEach((b) => b.classList.toggle('is-active', b.dataset.value === String(v)));
  set(initial);
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      if (b.disabled || b.classList.contains('is-active')) return;
      set(b.dataset.value);
      onPick(b.dataset.value);
    })
  );
  return { set, buttons };
}

function bindRange(input, output, fmt, apply) {
  const handle = () => {
    apply(input.value);
    output.textContent = fmt(input.value);
    scheduleRender();
  };
  input.addEventListener('input', handle);
  output.textContent = fmt(input.value);
}

let toastTimer = 0;
function toast(msg, kind = 'ok') {
  const el = $('toast');
  el.textContent = msg;
  el.className = `toast show${kind === 'err' ? ' err' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------------- cableado de controles ---------------- */

// 01 · contenido
const urlInput = $('urlInput');

function syncUrlAssist() {
  const v = state.data.trim();
  let valid = false;
  try {
    const u = new URL(v);
    valid = u.protocol === 'http:' || u.protocol === 'https:';
  } catch (e) { /* aún no es URL */ }
  $('urlOk').classList.toggle('hidden', !valid);

  const looksLikeDomain = !!v && !/^[a-z][a-z0-9+.-]*:/i.test(v) && /^[^\s]+\.[^\s]{2,}/.test(v);
  $('btnHttps').classList.toggle('hidden', !looksLikeDomain);
}

urlInput.addEventListener('input', () => {
  state.data = urlInput.value;
  $('charCount').textContent = `${state.data.length} caracteres`;
  $('charCount').classList.toggle('over', state.data.length > 800);
  syncUrlAssist();
  scheduleRender();
});

$('btnHttps').addEventListener('click', () => {
  urlInput.value = 'https://' + state.data.trim();
  urlInput.dispatchEvent(new Event('input'));
  urlInput.focus();
});

// 02 · color
const QR_PRESETS = ['#000000', '#0F172A', '#1E3A8A', '#1D4ED8', '#2563EB', '#0284C7', '#7C3AED', '#DB2777', '#059669', '#D97706'];
const GRAD_PRESETS = ['#0284C7', '#0891B2', '#4F46E5', '#7C3AED', '#DB2777', '#059669'];
const BG_PRESETS = ['#FFFFFF', '#F8FAFC', '#EFF6FF', '#FEFCE8', '#FDF2F8', '#0F172A'];

createColorControl($('colorMain'), {
  value: state.color, presets: QR_PRESETS, label: 'color del QR',
  onChange: (c) => { state.color = c; scheduleRender(); },
});
createColorControl($('colorGrad'), {
  value: state.color2, presets: GRAD_PRESETS, label: 'segundo color del degradado',
  onChange: (c) => { state.color2 = c; scheduleRender(); },
});
const ctlBg = createColorControl($('colorBg'), {
  value: state.bg, presets: BG_PRESETS, label: 'color de fondo',
  onChange: (c) => { state.bg = c; scheduleRender(); },
});
createColorControl($('colorCorner'), {
  value: state.cornerColor, presets: QR_PRESETS.slice(0, 8), label: 'color de las esquinas',
  onChange: (c) => { state.cornerColor = c; scheduleRender(); },
});

$('swGradient').addEventListener('change', (e) => {
  state.gradientOn = e.target.checked;
  $('gradientPanel').classList.toggle('hidden', !state.gradientOn);
  scheduleRender();
});

bindSegment($('segGradType'), state.gradType, (v) => {
  state.gradType = v;
  $('rotField').classList.toggle('hidden', v === 'radial');
  scheduleRender();
});
bindRange($('rangeRot'), $('outRot'), (v) => `${v}°`, (v) => { state.gradRotation = +v; });

function syncJpegNote() {
  $('jpegNote').classList.toggle('hidden', !(state.format === 'jpeg' && state.transparent));
}

$('chkTransparent').addEventListener('change', (e) => {
  state.transparent = e.target.checked;
  ctlBg.root.classList.toggle('is-disabled', state.transparent);
  syncJpegNote();
  scheduleRender();
});

$('swCorners').addEventListener('change', (e) => {
  state.cornersCustom = e.target.checked;
  $('cornerPanel').classList.toggle('hidden', !state.cornersCustom);
  scheduleRender();
});

// 03 · estilo
bindSegment($('gridDots'), state.dotType, (v) => { state.dotType = v; scheduleRender(); });
bindSegment($('gridCornerSquare'), state.cornerSquareType, (v) => { state.cornerSquareType = v; scheduleRender(); });
bindSegment($('gridCornerDot'), state.cornerDotType, (v) => { state.cornerDotType = v; scheduleRender(); });
bindRange($('rangeMargin'), $('outMargin'), (v) => `${v}%`, (v) => { state.marginPct = +v; });

// 04 · logo
const dropzone = $('dropzone');
const fileLogo = $('fileLogo');

dropzone.addEventListener('click', () => fileLogo.click());
dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileLogo.click(); }
});
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-drag'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-drag'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('is-drag');
  loadLogo(e.dataTransfer.files && e.dataTransfer.files[0]);
});
fileLogo.addEventListener('change', () => {
  loadLogo(fileLogo.files && fileLogo.files[0]);
  fileLogo.value = '';
});

// pegar una imagen desde el portapapeles también añade el logo
document.addEventListener('paste', (e) => {
  const items = [...((e.clipboardData && e.clipboardData.items) || [])];
  const it = items.find((i) => i.type.startsWith('image/'));
  if (!it) return;
  const f = it.getAsFile();
  if (f) {
    e.preventDefault();
    loadLogo(f);
  }
});

$('btnRemoveLogo').addEventListener('click', () => {
  state.logo = null;
  state.logoName = '';
  syncLogoUI();
  scheduleRender();
  toast('Logo eliminado');
});

bindRange($('rangeLogoSize'), $('outLogoSize'), (v) => `${v}%`, (v) => { state.logoSize = +v / 100; });
bindRange($('rangeLogoMargin'), $('outLogoMargin'), (v) => `${v} px`, (v) => { state.logoMargin = +v; });

$('swHideDots').addEventListener('change', (e) => {
  state.hideDots = e.target.checked;
  scheduleRender();
});

// exportar
bindSegment($('segFormat'), state.format, (v) => {
  state.format = v;
  syncJpegNote();
  scheduleRender();
});
bindSegment($('segSize'), String(state.size), (v) => {
  state.size = parseInt(v, 10);
  scheduleRender();
});
ecSeg = bindSegment($('segEC'), state.ec, (v) => {
  state.ec = v;
  scheduleRender();
});

$('btnDownload').addEventListener('click', downloadQR);
$('btnCopy').addEventListener('click', copyPNG);

/* ---------------- arranque ---------------- */

$('year').textContent = String(new Date().getFullYear());
syncLogoUI();
syncUrlAssist();
syncJpegNote();
render();
