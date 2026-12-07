(function initWorkbench(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  const OPERATORS = ['>=', '>', '<=', '<'];
  const THRESHOLD_OPTIONS = [50000, 25000, 40000, 20000];
  const RATE_OPTIONS = [
    { value: 0.2, label: '20% (0.20)' },
    { value: 0.1, label: '10% (0.10)' },
    { value: 0.15, label: '15% (0.15)' },
    { value: 0.05, label: '5% (0.05)' },
    { value: 0, label: '0%' },
  ];

  const DOWN_ARROW_SVG =
    '<div class="flow-arrow" aria-hidden="true">' +
    '<svg viewBox="0 0 16 18" width="16" height="18" shape-rendering="crispEdges">' +
    '<rect x="7" y="0" width="2" height="11" fill="#D9E8F7" />' +
    '<rect x="4" y="10" width="8" height="2" fill="#D9E8F7" />' +
    '<rect x="5" y="12" width="6" height="2" fill="#D9E8F7" />' +
    '<rect x="6" y="14" width="4" height="2" fill="#D9E8F7" />' +
    '<rect x="7" y="16" width="2" height="2" fill="#D9E8F7" />' +
    '</svg></div>';

  const RIGHT_ARROW_SVG =
    '<svg class="flow-right-arrow" viewBox="0 0 26 16" width="26" height="16" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="0" y="7" width="18" height="2" fill="#7DD3FC" />' +
    '<rect x="16" y="4" width="2" height="8" fill="#7DD3FC" />' +
    '<rect x="18" y="5" width="2" height="6" fill="#7DD3FC" />' +
    '<rect x="20" y="6" width="2" height="4" fill="#7DD3FC" />' +
    '<rect x="22" y="7" width="2" height="2" fill="#7DD3FC" />' +
    '</svg>';

  const BRANCH_ELBOW_SVG =
    '<svg class="branch-elbow-svg" viewBox="0 0 24 22" width="24" height="22" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="2" y="0" width="2" height="12" fill="#7DD3FC" />' +
    '<rect x="2" y="10" width="16" height="2" fill="#7DD3FC" />' +
    '<rect x="16" y="7" width="2" height="8" fill="#7DD3FC" />' +
    '<rect x="18" y="8" width="2" height="6" fill="#7DD3FC" />' +
    '<rect x="20" y="9" width="2" height="4" fill="#7DD3FC" />' +
    '<rect x="22" y="10" width="2" height="2" fill="#7DD3FC" />' +
    '</svg>';

  const DRAG_GRIP_SVG =
    '<svg class="drag-grip-icon" viewBox="0 0 12 16" width="12" height="16" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="2" y="2" width="3" height="3" fill="currentColor" />' +
    '<rect x="7" y="2" width="3" height="3" fill="currentColor" />' +
    '<rect x="2" y="7" width="3" height="3" fill="currentColor" />' +
    '<rect x="7" y="7" width="3" height="3" fill="currentColor" />' +
    '<rect x="2" y="12" width="3" height="3" fill="currentColor" />' +
    '<rect x="7" y="12" width="3" height="3" fill="currentColor" />' +
    '</svg>';

  const DIAMOND_BG_SVG =
    '<svg class="diamond-bg-svg" viewBox="0 0 380 98" preserveAspectRatio="none" aria-hidden="true">' +
    '<polygon class="diamond-shadow" points="193,6 376,52 193,97 10,52" />' +
    '<polygon class="diamond-shape" points="190,3 373,49 190,95 7,49" />' +
    '<polyline class="diamond-bevel" points="18,49 190,9 362,49" fill="none" />' +
    '</svg>';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightPseudoCode(rawText) {
    const commentIdx = rawText.indexOf('//');
    const codePart = commentIdx >= 0 ? rawText.slice(0, commentIdx) : rawText;
    const commentPart = commentIdx >= 0 ? rawText.slice(commentIdx) : '';

    const escaped = esc(codePart);
    const tokenRe =
      /(&quot;[^&]*?&quot;|\b(?:MULAI|SELESAI)\b|\b(?:INPUT|TAMPILKAN)\b|\b(?:SELAIN ITU JIKA|SELAIN ITU|AKHIR JIKA|JIKA|MAKA)\b|\b(?:subtotal|diskon|totalBayar|uangBayar|kembalian|kurang|statusBayar)\b|\b\d+(?:\.\d+)?\b|&gt;=|&lt;=|&gt;|&lt;|=)/g;

    const highlightedCode = escaped.replace(tokenRe, (tok) => {
      if (tok.startsWith('&quot;')) return `<span class="tok-str">${tok}</span>`;
      if (tok === 'MULAI' || tok === 'SELESAI') return `<span class="tok-term">${tok}</span>`;
      if (tok === 'INPUT' || tok === 'TAMPILKAN') return `<span class="tok-io">${tok}</span>`;
      if (
        tok === 'JIKA' ||
        tok === 'MAKA' ||
        tok === 'SELAIN ITU JIKA' ||
        tok === 'SELAIN ITU' ||
        tok === 'AKHIR JIKA'
      ) {
        return `<span class="tok-cond">${tok}</span>`;
      }
      if (
        tok === 'subtotal' ||
        tok === 'diskon' ||
        tok === 'totalBayar' ||
        tok === 'uangBayar' ||
        tok === 'kembalian' ||
        tok === 'kurang' ||
        tok === 'statusBayar'
      ) {
        return `<span class="tok-var">${tok}</span>`;
      }
      if (/^\d/.test(tok)) return `<span class="tok-num">${tok}</span>`;
      return `<span class="tok-op">${tok}</span>`;
    });

    const highlightedComment = commentPart
      ? `<span class="tok-comment">${esc(commentPart)}</span>`
      : '';
    return highlightedCode + highlightedComment;
  }

  function canDropPair(item, target) {
    if (!item || !target || item === target) return false;
    if (
      item === 'total' &&
      (target === 'total-top' || target === 'total-bottom' || target === 'branch-0' || target === 'branch-1')
    ) {
      return true;
    }
    if ((item === 'branch-0' || item === 'branch-1') && (target === 'branch-0' || target === 'branch-1')) {
      return true;
    }
    if ((item === 'tf-0-a' && target === 'tf-0-b') || (item === 'tf-0-b' && target === 'tf-0-a')) {
      return true;
    }
    if ((item === 'tf-1-a' && target === 'tf-1-b') || (item === 'tf-1-b' && target === 'tf-1-a')) {
      return true;
    }
    if ((item === 'pay-a' && target === 'pay-b') || (item === 'pay-b' && target === 'pay-a')) {
      return true;
    }
    return false;
  }

  class WorkbenchUI {
    constructor(containers, handlers) {
      this.blocksEl = containers.blocksEl;
      this.pseudoEl = containers.pseudoEl;
      this.flowEl = containers.flowEl;
      this.helpEl = containers.helpEl;
      this.undoBtn = containers.undoBtn;
      this.resetBtn = containers.resetBtn;
      this.handlers = handlers;
      this.calcSubtotal = 50000;
      this.calcPercent = 20;
      this.draggingId = null;

      if (this.undoBtn) {
        this.undoBtn.addEventListener('click', () => this.handlers.onWorkbenchAction('undo', {}));
      }
      if (this.resetBtn) {
        this.resetBtn.addEventListener('click', () => this.handlers.onWorkbenchAction('reset-mission', {}));
      }
    }

    render(logic, track, activeStep, canUndo) {
      if (this.undoBtn) this.undoBtn.disabled = !canUndo;
      this.renderBlocks(logic, track, activeStep);
      this.renderPseudocode(logic, track, activeStep);
      this.renderFlowchart(logic, track, activeStep);
      this.renderJalurAHelp(track);
    }

    dispatchDrop(item, target) {
      if ((item === 'branch-0' && target === 'branch-1') || (item === 'branch-1' && target === 'branch-0')) {
        this.handlers.onWorkbenchAction('swap-branches', { viaDnd: true });
      } else if (item === 'total' && (target === 'total-top' || target === 'branch-0')) {
        this.handlers.onWorkbenchAction('set-total-pos', { value: true, viaDnd: true });
      } else if (item === 'total' && (target === 'total-bottom' || target === 'branch-1')) {
        this.handlers.onWorkbenchAction('set-total-pos', { value: false, viaDnd: true });
      } else if ((item === 'tf-0-a' && target === 'tf-0-b') || (item === 'tf-0-b' && target === 'tf-0-a')) {
        this.handlers.onWorkbenchAction('swap-tf', { index: 0, viaDnd: true });
      } else if ((item === 'tf-1-a' && target === 'tf-1-b') || (item === 'tf-1-b' && target === 'tf-1-a')) {
        this.handlers.onWorkbenchAction('swap-tf', { index: 1, viaDnd: true });
      } else if ((item === 'pay-a' && target === 'pay-b') || (item === 'pay-b' && target === 'pay-a')) {
        this.handlers.onWorkbenchAction('swap-pay-tf', { viaDnd: true });
      }
    }

    bindInteractive(rootEl) {
      // Inline dropdowns & accessible controls ("ngisi / pilih langsung")
      rootEl.querySelectorAll('[data-action]').forEach((el) => {
        const action = el.dataset.action;
        const evt = el.tagName === 'SELECT' ? 'change' : 'click';
        el.addEventListener(evt, (e) => {
          e.stopPropagation();
          this.handlers.onWorkbenchAction(action, {
            index: el.dataset.index !== undefined ? Number(el.dataset.index) : null,
            value: el.value,
          });
        });
        // Prevent dragging the parent card while picking a select option or tapping a non-drag action button
        if (el.tagName === 'SELECT' || (el.tagName === 'BUTTON' && !el.dataset.dragItem)) {
          el.addEventListener('mousedown', (e) => e.stopPropagation());
          el.addEventListener('pointerdown', (e) => e.stopPropagation());
        }
      });

      // Full Drag & Drop (mouse + keyboard accessible Enter/Space swap on non-button draggable handles)
      const draggables = rootEl.querySelectorAll('[data-drag-item]');
      const dropZones = rootEl.querySelectorAll('[data-drop-zone]');

      draggables.forEach((el) => {
        el.addEventListener('dragstart', (e) => {
          e.stopPropagation();
          this.draggingId = el.dataset.dragItem;
          el.classList.add('is-dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', this.draggingId);
          }
          rootEl.classList.add('is-dnd-active');
        });

        el.addEventListener('dragend', () => {
          this.draggingId = null;
          el.classList.remove('is-dragging');
          rootEl.classList.remove('is-dnd-active');
          rootEl.querySelectorAll('.is-drop-over').forEach((z) => z.classList.remove('is-drop-over'));
        });

        // Keyboard accessibility for non-button drag items (native buttons fire click on Enter/Space)
        el.addEventListener('keydown', (e) => {
          if (el.tagName === 'BUTTON') return;
          if (e.target !== el) return;
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          const item = el.dataset.dragItem;
          if (item === 'total') {
            this.handlers.onWorkbenchAction('toggle-total-pos', { viaDnd: true });
          } else if (item === 'branch-0' || item === 'branch-1') {
            this.handlers.onWorkbenchAction('swap-branches', { viaDnd: true });
          } else if (item === 'tf-0-a' || item === 'tf-0-b') {
            this.handlers.onWorkbenchAction('swap-tf', { index: 0, viaDnd: true });
          } else if (item === 'tf-1-a' || item === 'tf-1-b') {
            this.handlers.onWorkbenchAction('swap-tf', { index: 1, viaDnd: true });
          } else if (item === 'pay-a' || item === 'pay-b') {
            this.handlers.onWorkbenchAction('swap-pay-tf', { viaDnd: true });
          }
        });
      });

      dropZones.forEach((zone) => {
        zone.addEventListener('dragover', (e) => {
          const item = this.draggingId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
          const target = zone.dataset.dropZone;
          if (canDropPair(item, target)) {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
            zone.classList.add('is-drop-over');
          }
        });

        zone.addEventListener('dragleave', () => {
          zone.classList.remove('is-drop-over');
        });

        zone.addEventListener('drop', (e) => {
          const item = this.draggingId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
          const target = zone.dataset.dropZone;
          if (!canDropPair(item, target)) return;
          e.preventDefault();
          e.stopPropagation();
          zone.classList.remove('is-drop-over');
          rootEl.classList.remove('is-dnd-active');
          this.draggingId = null;
          this.dispatchDrop(item, target);
        });
      });
    }

    buildOpOptions(selected) {
      return OPERATORS.map(
        (op) => `<option value="${esc(op)}"${op === selected ? ' selected' : ''}>${esc(op)}</option>`
      ).join('');
    }

    buildThresholdControl(idx, val, isJalurA, idPrefix) {
      if (!isJalurA) return `<strong class="diamond-val">${val}</strong>`;
      return (
        `<label class="sr-only" for="${idPrefix}-thresh-${idx}">Batas syarat ${idx + 1}</label>` +
        `<select id="${idPrefix}-thresh-${idx}" class="diamond-select" data-action="branch-threshold" data-index="${idx}">` +
        THRESHOLD_OPTIONS.map((v) => `<option value="${v}"${v === val ? ' selected' : ''}>${v}</option>`).join('') +
        `</select>`
      );
    }

    buildRateControl(idx, rate, isJalurA, idPrefix) {
      if (!isJalurA) return `<strong>${Math.round(rate * 100)}%</strong>`;
      return (
        `<label class="sr-only" for="${idPrefix}-rate-${idx}">Persen diskon ${idx + 1}</label>` +
        `<select id="${idPrefix}-rate-${idx}" class="proc-select" data-action="branch-rate" data-index="${idx}">` +
        RATE_OPTIONS.map(
          (opt) => `<option value="${opt.value}"${Math.abs(opt.value - rate) < 0.001 ? ' selected' : ''}>${opt.label}</option>`
        ).join('') +
        `</select>`
      );
    }

    buildConnectorSelect(logic, idPrefix) {
      const isSep = logic.connectorMode === 'separate_if';
      return (
        `<div class="connector-select-wrap">` +
        `<label class="sr-only" for="${idPrefix}-connector">Jenis sambungan syarat kedua</label>` +
        `<select id="${idPrefix}-connector" class="connector-select${isSep ? ' is-separate-if' : ''}" data-action="set-connector">` +
        `<option value="else_if"${!isSep ? ' selected' : ''}>SELAIN ITU JIKA (Berantai)</option>` +
        `<option value="separate_if"${isSep ? ' selected' : ''}>JIKA TERPISAH (2 IF)</option>` +
        `</select>` +
        `</div>`
      );
    }

    renderBlocks(logic, track, activeStep) {
      const activeBlock = activeStep ? activeStep.blockId : null;
      const b1 = logic.branches[0];
      const b2 = logic.branches[1];
      const isJalurA = track === 'A';
      const isJalurC = track === 'C';
      const isSep = logic.connectorMode === 'separate_if';

      const actClass = (id) => (activeBlock === id ? ' is-active-step' : '');

      const totalBlockHtml = `
        <div class="fc-block fc-process is-draggable${actClass('blk-total')}${logic.totalBeforeDiscount ? ' is-early-bug' : ''}"
             id="blk-total" draggable="true" tabindex="0" data-drag-item="total"
             aria-label="Blok totalBayar, seret ke slot atas atau bawah percabangan"
             title="Seret blok totalBayar ke slot atas atau bawah percabangan">
          <div class="fc-process-formula">
            <span class="drag-handle" aria-hidden="true">${DRAG_GRIP_SVG}</span>
            <span>totalBayar =</span>
            ${
              isJalurA
                ? `<label class="sr-only" for="rumpang-formula">Rumus totalBayar</label>
                   <select id="rumpang-formula" class="proc-select" data-action="total-formula">
                     <option value="subtotal - diskon"${logic.totalFormula === 'subtotal - diskon' ? ' selected' : ''}>subtotal - diskon</option>
                     <option value="subtotal + diskon"${logic.totalFormula === 'subtotal + diskon' ? ' selected' : ''}>subtotal + diskon</option>
                     <option value="diskon - subtotal"${logic.totalFormula === 'diskon - subtotal' ? ' selected' : ''}>diskon - subtotal</option>
                   </select>`
                : `<strong>${esc(logic.totalFormula)}</strong>`
            }
          </div>
          <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="toggle-total-pos" aria-label="Pindahkan posisi blok totalBayar">${logic.totalBeforeDiscount ? 'Ke Bawah' : 'Ke Atas'}</button>
        </div>
      `;

      const topDropSlot = !logic.totalBeforeDiscount
        ? `<div class="dnd-drop-slot" data-drop-zone="total-top">Seret blok <code>totalBayar</code> ke sini (sebelum diskon)</div>`
        : '';
      const bottomDropSlot = logic.totalBeforeDiscount
        ? `<div class="dnd-drop-slot" data-drop-zone="total-bottom">Seret blok <code>totalBayar</code> ke sini (sesudah diskon)</div>`
        : '';

      const decisionPairHtml = `
        <div class="decision-unit is-draggable" draggable="true" tabindex="0" data-drag-item="branch-0" data-drop-zone="branch-0"
             aria-label="Syarat 1, seret ke Syarat 2 untuk menukar urutan"
             title="Seret kartu Syarat 1 ke Syarat 2 untuk menukar urutan">
          <div class="unit-drag-bar">
            <span class="drag-handle">${DRAG_GRIP_SVG} Seret syarat</span>
            <div class="unit-bar-right">
              <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="swap-branches" aria-label="Tukar urutan Syarat 1 dan Syarat 2">Tukar</button>
              <span class="unit-tag">Syarat 1</span>
            </div>
          </div>
          <div class="fc-diamond${actClass('blk-branch-1')}" id="blk-branch-1">
            ${DIAMOND_BG_SVG}
            <div class="diamond-content">
              <div class="diamond-kw">JIKA</div>
              <div class="diamond-expr">
                <span>subtotal</span>
                <label class="sr-only" for="op-branch-0">Operator syarat 1</label>
                <select id="op-branch-0" class="diamond-select" data-action="branch-op" data-index="0">
                  ${this.buildOpOptions(b1.operator)}
                </select>
                ${this.buildThresholdControl(0, b1.threshold, isJalurA, 'blk')}
              </div>
            </div>
          </div>

          <div class="branch-rail">
            ${BRANCH_ELBOW_SVG}
            <button type="button" class="path-chip is-draggable ${b1.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                    draggable="true" data-action="swap-tf" data-index="0" data-drag-item="tf-0-a" data-drop-zone="tf-0-a"
                    title="Ketuk atau seret ke label Ya/Tidak di bawah untuk menukar jalur">
              ${b1.swapTrueFalse ? 'Tidak!' : 'Ya'}
            </button>
            <div class="fc-process-mini${actClass('blk-branch-1-act')}${b1.swapTrueFalse ? ' is-swapped' : ''}" id="blk-branch-1-act">
              <span>diskon = ${this.buildRateControl(0, b1.rate, isJalurA, 'blk')}</span>
            </div>
          </div>

          <div class="branch-rail branch-rail-else">
            <button type="button" class="path-chip is-draggable ${b1.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                    draggable="true" data-action="swap-tf" data-index="0" data-drag-item="tf-0-b" data-drop-zone="tf-0-b"
                    title="Ketuk atau seret ke label Ya/Tidak di atas untuk menukar jalur">
              ${b1.swapTrueFalse ? 'Ya!' : 'Tidak'}
            </button>
            <div class="fc-path-next">Lanjut cek Syarat 2 (ketuk/seret Ya/Tidak untuk tukar)</div>
          </div>
        </div>

        ${this.buildConnectorSelect(logic, 'blk')}

        <div class="decision-unit is-draggable" draggable="true" tabindex="0" data-drag-item="branch-1" data-drop-zone="branch-1"
             aria-label="Syarat 2, seret ke Syarat 1 untuk menukar urutan"
             title="Seret kartu Syarat 2 ke Syarat 1 untuk menukar urutan">
          <div class="unit-drag-bar">
            <span class="drag-handle">${DRAG_GRIP_SVG} Seret syarat</span>
            <div class="unit-bar-right">
              <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="swap-branches" aria-label="Tukar urutan Syarat 2 dan Syarat 1">Tukar</button>
              <span class="unit-tag">Syarat 2</span>
            </div>
          </div>
          <div class="fc-diamond${actClass('blk-branch-2')}" id="blk-branch-2">
            ${DIAMOND_BG_SVG}
            <div class="diamond-content">
              <div class="diamond-kw">${isSep ? 'JIKA TERPISAH' : 'SELAIN ITU JIKA'}</div>
              <div class="diamond-expr">
                <span>subtotal</span>
                <label class="sr-only" for="op-branch-1">Operator syarat 2</label>
                <select id="op-branch-1" class="diamond-select" data-action="branch-op" data-index="1">
                  ${this.buildOpOptions(b2.operator)}
                </select>
                ${this.buildThresholdControl(1, b2.threshold, isJalurA, 'blk')}
              </div>
            </div>
          </div>

          <div class="branch-rail">
            ${BRANCH_ELBOW_SVG}
            <button type="button" class="path-chip is-draggable ${b2.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                    draggable="true" data-action="swap-tf" data-index="1" data-drag-item="tf-1-a" data-drop-zone="tf-1-a"
                    title="Ketuk atau seret ke label Ya/Tidak di bawah untuk menukar jalur">
              ${b2.swapTrueFalse ? 'Tidak!' : 'Ya'}
            </button>
            <div class="fc-process-mini${actClass('blk-branch-2-act')}${b2.swapTrueFalse ? ' is-swapped' : ''}" id="blk-branch-2-act">
              <span>diskon = ${this.buildRateControl(1, b2.rate, isJalurA, 'blk')}</span>
            </div>
          </div>

          <div class="branch-rail branch-rail-else">
            <button type="button" class="path-chip is-draggable ${b2.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                    draggable="true" data-action="swap-tf" data-index="1" data-drag-item="tf-1-b" data-drop-zone="tf-1-b"
                    title="Ketuk atau seret ke label Ya/Tidak di atas untuk menukar jalur">
              ${b2.swapTrueFalse ? 'Ya!' : 'Tidak'}
            </button>
            <div class="fc-process-mini fc-process-else${actClass('blk-else-act')}" id="blk-else-act">
              ${
                isJalurA
                  ? `<span>diskon =</span>
                     <label class="sr-only" for="rumpang-else">Nilai diskon selain itu</label>
                     <select id="rumpang-else" class="proc-select" data-action="else-rate">
                       <option value="0"${Number(logic.elseRate) === 0 ? ' selected' : ''}>0 (0%)</option>
                       <option value="0.1"${Math.abs(Number(logic.elseRate) - 0.1) < 0.001 ? ' selected' : ''}>10%</option>
                     </select>`
                  : `<strong>diskon = 0</strong>`
              }
            </div>
          </div>
        </div>
      `;

      const payCfg = logic.payment || { operator: '>=', swapTrueFalse: false };
      const jalurCHtml = isJalurC
        ? `
          ${DOWN_ARROW_SVG}
          <div class="fc-block fc-io${actClass('blk-input-pay')}" id="blk-input-pay">
            <div class="fc-io-inner">INPUT uangBayar</div>
          </div>
          ${DOWN_ARROW_SVG}
          <div class="decision-unit">
            <div class="unit-drag-bar">
              <span class="drag-handle">${DRAG_GRIP_SVG} Ketuk / seret Ya-Tidak untuk tukar</span>
              <span class="unit-tag">Cek Bayar</span>
            </div>
            <div class="fc-diamond${actClass('blk-pay-cond')}" id="blk-pay-cond">
              ${DIAMOND_BG_SVG}
              <div class="diamond-content">
                <div class="diamond-kw">JIKA (CEK BAYAR)</div>
                <div class="diamond-expr">
                  <span>uangBayar</span>
                  <label class="sr-only" for="op-pay">Operator cek uangBayar</label>
                  <select id="op-pay" class="diamond-select" data-action="pay-op">
                    ${this.buildOpOptions(payCfg.operator)}
                  </select>
                  <strong class="diamond-val">totalBayar</strong>
                </div>
              </div>
            </div>

            <div class="branch-rail">
              ${BRANCH_ELBOW_SVG}
              <button type="button" class="path-chip is-draggable ${payCfg.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                      draggable="true" data-action="swap-pay-tf" data-drag-item="pay-a" data-drop-zone="pay-a"
                      title="Ketuk atau seret ke label di bawah untuk tukar Ya/Tidak">
                ${payCfg.swapTrueFalse ? 'Tidak!' : 'Ya'}
              </button>
              <div class="fc-process-mini${actClass('blk-pay-true')}${payCfg.swapTrueFalse ? ' is-swapped' : ''}" id="blk-pay-true">
                <span>Kembalian = bayar - total</span>
              </div>
            </div>

            <div class="branch-rail branch-rail-else">
              <button type="button" class="path-chip is-draggable ${payCfg.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                      draggable="true" data-action="swap-pay-tf" data-drag-item="pay-b" data-drop-zone="pay-b"
                      title="Ketuk atau seret ke label di atas untuk tukar Ya/Tidak">
                ${payCfg.swapTrueFalse ? 'Ya!' : 'Tidak'}
              </button>
              <div class="fc-process-mini fc-process-else${actClass('blk-pay-false')}" id="blk-pay-false">
                <span>Uang Kurang = total - bayar</span>
              </div>
            </div>
          </div>
        `
        : '';

      const jalurAScaffold = isJalurA
        ? `
          <div class="scaffolding-note">
            <div class="scaffolding-head">
              <strong>Jalur A (Pendampingan)</strong>
              <button type="button" class="btn btn-amber btn-xs" data-action="load-jalur-a-drill">Muat Soal Rumpang</button>
            </div>
            <p>Pilih tanda <code>&gt;=</code>, batas <code>50000</code> / <code>25000</code>, dan persen <code>20%</code> / <code>10%</code>. Tab <strong>Bantuan</strong> berisi 5 simbol &amp; kalkulator.</p>
          </div>
        `
        : '';

      this.blocksEl.innerHTML = `
        <div class="dnd-tip-bar">
          <span><strong>Seret atau Ketuk:</strong> Seret blok atau klik tombol <strong>Tukar / Pindah / Ya-Tidak</strong> untuk menyusun logika. Pilih operator langsung di dalam blok.</span>
        </div>
        ${jalurAScaffold}
        <div class="block-stack">
          <div class="fc-block fc-terminator${actClass('blk-start')}" id="blk-start">MULAI</div>
          ${DOWN_ARROW_SVG}
          <div class="fc-block fc-io${actClass('blk-input-subtotal')}" id="blk-input-subtotal">
            <div class="fc-io-inner">INPUT subtotal</div>
          </div>
          ${DOWN_ARROW_SVG}
          ${topDropSlot}
          ${logic.totalBeforeDiscount ? totalBlockHtml : decisionPairHtml}
          ${DOWN_ARROW_SVG}
          ${logic.totalBeforeDiscount ? decisionPairHtml : totalBlockHtml}
          ${bottomDropSlot}
          ${jalurCHtml}
          ${DOWN_ARROW_SVG}
          <div class="fc-block fc-io${actClass('blk-output')}" id="blk-output">
            <div class="fc-io-inner">${isJalurC ? 'TAMPILKAN Struk &amp; Bayar' : 'TAMPILKAN STRUK'}</div>
          </div>
          ${DOWN_ARROW_SVG}
          <div class="fc-block fc-terminator${actClass('blk-end')}" id="blk-end">SELESAI</div>
        </div>
      `;

      this.bindInteractive(this.blocksEl);
    }

    renderPseudocode(logic, track, activeStep) {
      const lines = AK.generatePseudocodeLines(logic, track);
      const activeId = activeStep ? activeStep.pseudoLineId : null;
      const modeLabel = logic.connectorMode === 'separate_if' ? 'JIKA TERPISAH' : 'SELAIN ITU JIKA';

      const htmlLines = lines
        .map((line, i) => {
          const isAct = activeId && line.id === activeId;
          const indentPad = '&nbsp;&nbsp;'.repeat(line.indent);
          const numStr = String(i + 1).padStart(2, '0');
          return `
            <div class="pseudo-line${isAct ? ' is-active-step' : ''}">
              <span class="pseudo-gutter" aria-hidden="true">${isAct ? '&gt;' : ''}${numStr}</span>
              <span class="pseudo-code">${indentPad}${highlightPseudoCode(line.text)}</span>
            </div>
          `;
        })
        .join('');

      this.pseudoEl.innerHTML = `
        <div class="pseudo-editor-window" role="region" aria-label="Editor Pseudocode Live">
          <div class="pseudo-editor-bar">
            <div class="pseudo-editor-title">
              <span class="px-sq px-sq-cyan" aria-hidden="true"></span>
              <span class="px-sq px-sq-yellow" aria-hidden="true"></span>
              <span class="px-sq px-sq-green" aria-hidden="true"></span>
              <span>algokantin.pseudo</span>
              <span class="pseudo-badge">${lines.length} baris</span>
            </div>
            <button type="button" class="btn btn-cyan btn-xs" id="btn-copy-pseudo">Salin</button>
          </div>
          <div class="pseudocode-box">${htmlLines}</div>
          <div class="pseudo-editor-footer">
            <span>Jalur ${esc(track)} | ${esc(modeLabel)}</span>
            <span>${activeStep ? `Aktif: ${esc(activeStep.title)}` : 'Sinkron otomatis dari blok & flowchart'}</span>
          </div>
        </div>
      `;

      const copyBtn = this.pseudoEl.querySelector('#btn-copy-pseudo');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => this.handlers.onCopyPseudocode());
      }
    }

    // Interactive Pure Drag & Drop + Inline-Editable Flowchart Diagram (ZERO top rearrange buttons!)
    renderFlowchart(logic, track, activeStep) {
      const activeFlow = activeStep ? activeStep.flowNodeId : null;
      const b1 = logic.branches[0];
      const b2 = logic.branches[1];
      const isJalurA = track === 'A';
      const isJalurC = track === 'C';
      const isSep = logic.connectorMode === 'separate_if';
      const act = (id) => (activeFlow === id ? ' is-active-step' : '');

      const totalFlowNode = `
        <div class="fl-proc-box is-draggable${act('fl-total')}${logic.totalBeforeDiscount ? ' is-early-bug' : ''}"
             draggable="true" tabindex="0" data-drag-item="total"
             title="Seret kotak totalBayar ke slot atas atau bawah percabangan">
          <div class="fl-proc-left">
            <span class="drag-handle" aria-hidden="true">${DRAG_GRIP_SVG}</span>
            <span class="fl-proc-text">totalBayar = ${esc(logic.totalFormula)}</span>
          </div>
          <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="toggle-total-pos">${logic.totalBeforeDiscount ? 'Ke Bawah' : 'Ke Atas'}</button>
        </div>
      `;

      const topDrop = !logic.totalBeforeDiscount
        ? `<div class="dnd-drop-slot fl-drop-slot" data-drop-zone="total-top">Lepas <code>totalBayar</code> di sini</div>`
        : '';
      const botDrop = logic.totalBeforeDiscount
        ? `<div class="dnd-drop-slot fl-drop-slot" data-drop-zone="total-bottom">Lepas <code>totalBayar</code> di sini</div>`
        : '';

      const decisionFlowPair = `
        <div class="fl-branch-group is-draggable" draggable="true" tabindex="0" data-drag-item="branch-0" data-drop-zone="branch-0"
             title="Seret Syarat 1 ke Syarat 2 untuk menukar urutan">
          <div class="fl-group-head">
            <span class="drag-handle">${DRAG_GRIP_SVG} Syarat 1</span>
            <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="swap-branches">Tukar</button>
          </div>
          <div class="fl-branch-row">
            <div class="fl-diamond-node${act('fl-b1-cond')}">
              ${DIAMOND_BG_SVG}
              <div class="fl-diamond-inner">
                <span class="fl-diamond-tag">Syarat 1</span>
                <div class="fl-diamond-expr">
                  <span>subtotal</span>
                  <label class="sr-only" for="fl-op-0">Operator flowchart syarat 1</label>
                  <select id="fl-op-0" class="diamond-select" data-action="branch-op" data-index="0">
                    ${this.buildOpOptions(b1.operator)}
                  </select>
                  ${this.buildThresholdControl(0, b1.threshold, isJalurA, 'fl')}
                </div>
              </div>
            </div>
            <div class="fl-right-arm">
              <button type="button" class="path-chip is-draggable ${b1.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                      draggable="true" data-action="swap-tf" data-index="0" data-drag-item="tf-0-a" data-drop-zone="tf-0-a"
                      title="Ketuk atau seret ke chip Tidak untuk tukar jalur">
                ${b1.swapTrueFalse ? 'Tidak!' : 'Ya'}
              </button>
              ${RIGHT_ARROW_SVG}
              <div class="fl-side-proc${act('fl-b1-act')}${b1.swapTrueFalse ? ' is-swapped' : ''}">
                diskon = ${Math.round(b1.rate * 100)}%
              </div>
            </div>
          </div>
          <div class="fl-down-spine">
            <button type="button" class="path-chip is-draggable ${b1.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                    draggable="true" data-action="swap-tf" data-index="0" data-drag-item="tf-0-b" data-drop-zone="tf-0-b"
                    title="Ketuk atau seret ke chip Ya untuk tukar jalur">
              ${b1.swapTrueFalse ? 'Ya!' : 'Tidak'}
            </button>
            ${DOWN_ARROW_SVG}
          </div>
        </div>

        ${this.buildConnectorSelect(logic, 'fl')}

        <div class="fl-branch-group is-draggable" draggable="true" tabindex="0" data-drag-item="branch-1" data-drop-zone="branch-1"
             title="Seret Syarat 2 ke Syarat 1 untuk menukar urutan">
          <div class="fl-group-head">
            <span class="drag-handle">${DRAG_GRIP_SVG} ${isSep ? 'JIKA Terpisah' : 'Syarat 2'}</span>
            <button type="button" class="btn btn-secondary btn-xs wb-tap-btn" data-action="swap-branches">Tukar</button>
          </div>
          <div class="fl-branch-row">
            <div class="fl-diamond-node${act('fl-b2-cond')}">
              ${DIAMOND_BG_SVG}
              <div class="fl-diamond-inner">
                <span class="fl-diamond-tag">${isSep ? 'JIKA Terpisah' : 'Syarat 2'}</span>
                <div class="fl-diamond-expr">
                  <span>subtotal</span>
                  <label class="sr-only" for="fl-op-1">Operator flowchart syarat 2</label>
                  <select id="fl-op-1" class="diamond-select" data-action="branch-op" data-index="1">
                    ${this.buildOpOptions(b2.operator)}
                  </select>
                  ${this.buildThresholdControl(1, b2.threshold, isJalurA, 'fl')}
                </div>
              </div>
            </div>
            <div class="fl-right-arm">
              <button type="button" class="path-chip is-draggable ${b2.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                      draggable="true" data-action="swap-tf" data-index="1" data-drag-item="tf-1-a" data-drop-zone="tf-1-a"
                      title="Ketuk atau seret ke chip Tidak untuk tukar jalur">
                ${b2.swapTrueFalse ? 'Tidak!' : 'Ya'}
              </button>
              ${RIGHT_ARROW_SVG}
              <div class="fl-side-proc${act('fl-b2-act')}${b2.swapTrueFalse ? ' is-swapped' : ''}">
                diskon = ${Math.round(b2.rate * 100)}%
              </div>
            </div>
          </div>
          <div class="fl-down-spine">
            <button type="button" class="path-chip is-draggable ${b2.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                    draggable="true" data-action="swap-tf" data-index="1" data-drag-item="tf-1-b" data-drop-zone="tf-1-b"
                    title="Ketuk atau seret ke chip Ya untuk tukar jalur">
              ${b2.swapTrueFalse ? 'Ya!' : 'Tidak'}
            </button>
            ${DOWN_ARROW_SVG}
          </div>
        </div>

        <div class="fl-proc-box fl-proc-else${act('fl-else-act')}">
          <span>${Number(logic.elseRate) === 0 ? 'diskon = 0' : `diskon = ${Math.round(logic.elseRate * 100)}%`}</span>
        </div>
      `;

      const payCfg = logic.payment || { operator: '>=', swapTrueFalse: false };
      const payFlowHtml = isJalurC
        ? `
          ${DOWN_ARROW_SVG}
          <div class="fc-block fc-io${act('fl-input-pay')}"><div class="fc-io-inner">INPUT uangBayar</div></div>
          ${DOWN_ARROW_SVG}
          <div class="fl-branch-group">
            <div class="fl-branch-row">
              <div class="fl-diamond-node${act('fl-pay-cond')}">
                ${DIAMOND_BG_SVG}
                <div class="fl-diamond-inner">
                  <span class="fl-diamond-tag">Cek Bayar</span>
                  <div class="fl-diamond-expr">
                    <span>bayar</span>
                    <label class="sr-only" for="fl-op-pay">Operator flowchart cek bayar</label>
                    <select id="fl-op-pay" class="diamond-select" data-action="pay-op">
                      ${this.buildOpOptions(payCfg.operator)}
                    </select>
                    <strong class="diamond-val">total</strong>
                  </div>
                </div>
              </div>
              <div class="fl-right-arm">
                <button type="button" class="path-chip is-draggable ${payCfg.swapTrueFalse ? 'path-chip-false' : 'path-chip-true'}"
                        draggable="true" data-action="swap-pay-tf" data-drag-item="pay-a" data-drop-zone="pay-a"
                        title="Ketuk atau seret ke chip Tidak untuk tukar jalur">
                  ${payCfg.swapTrueFalse ? 'Tidak!' : 'Ya'}
                </button>
                ${RIGHT_ARROW_SVG}
                <div class="fl-side-proc${act('fl-pay-true')}${payCfg.swapTrueFalse ? ' is-swapped' : ''}">
                  Kembalian
                </div>
              </div>
            </div>
            <div class="fl-down-spine">
              <button type="button" class="path-chip is-draggable ${payCfg.swapTrueFalse ? 'path-chip-false' : 'path-chip-else'}"
                      draggable="true" data-action="swap-pay-tf" data-drag-item="pay-b" data-drop-zone="pay-b"
                      title="Ketuk atau seret ke chip Ya untuk tukar jalur">
                ${payCfg.swapTrueFalse ? 'Ya!' : 'Tidak'}
              </button>
              ${DOWN_ARROW_SVG}
            </div>
          </div>
          <div class="fl-proc-box fl-proc-else${act('fl-pay-false')}">
            <span>Uang Kurang</span>
          </div>
        `
        : '';

      this.flowEl.innerHTML = `
        <div class="dnd-tip-bar">
          <span><strong>Seret atau Ketuk:</strong> Seret belah ketupat / kotak <code>totalBayar</code>, atau ketuk tombol <strong>Tukar / Ke Atas-Bawah / Ya-Tidak</strong> langsung di diagram!</span>
        </div>
        <div class="flowchart-wrap flowchart-canvas-grid" role="group" aria-label="Diagram Flowchart Interaktif Drag and Drop">
          <div class="fl-stack">
            <div class="fc-block fc-terminator${act('fl-start')}">MULAI</div>
            ${DOWN_ARROW_SVG}
            <div class="fc-block fc-io${act('fl-input-subtotal')}"><div class="fc-io-inner">INPUT subtotal</div></div>
            ${DOWN_ARROW_SVG}
            ${topDrop}
            ${logic.totalBeforeDiscount ? totalFlowNode : decisionFlowPair}
            ${DOWN_ARROW_SVG}
            ${logic.totalBeforeDiscount ? decisionFlowPair : totalFlowNode}
            ${botDrop}
            ${payFlowHtml}
            ${DOWN_ARROW_SVG}
            <div class="fc-block fc-io${act('fl-output')}"><div class="fc-io-inner">TAMPILKAN Struk</div></div>
            ${DOWN_ARROW_SVG}
            <div class="fc-block fc-terminator${act('fl-end')}">SELESAI</div>
          </div>
        </div>
      `;

      this.bindInteractive(this.flowEl);
    }

    renderJalurAHelp(track) {
      const fmt = AK.formatRp;
      const disk = Math.round(this.calcSubtotal * (this.calcPercent / 100));
      const total = this.calcSubtotal - disk;

      this.helpEl.innerHTML = `
        <div class="scaffolding-note">
          <strong>5 Simbol Flowchart (LKPD hlm. 24-25)</strong>
          <p>${track === 'A' ? 'Panduan utama Jalur A untuk merakit alur kasir.' : 'Referensi cepat bentuk flowchart untuk semua jalur.'}</p>
        </div>
        <div class="symbol-ref-grid">
          <div class="symbol-card">
            <div class="symbol-preview sym-oval">OVAL</div>
            <div><strong>Terminator</strong><span>Awal (MULAI) dan akhir (SELESAI).</span></div>
          </div>
          <div class="symbol-card">
            <div class="symbol-preview sym-io"><span>I / O</span></div>
            <div><strong>Jajar Genjang</strong><span>Masukan (INPUT) atau keluaran (TAMPILKAN).</span></div>
          </div>
          <div class="symbol-card">
            <div class="symbol-preview sym-proc">PROSES</div>
            <div><strong>Persegi Panjang</strong><span>Hitung rumus (diskon, totalBayar).</span></div>
          </div>
          <div class="symbol-card">
            <div class="symbol-preview sym-dec">SYARAT?</div>
            <div><strong>Belah Ketupat</strong><span>Uji syarat ke jalur Ya (True) / Tidak (False).</span></div>
          </div>
          <div class="symbol-card">
            <div class="symbol-preview sym-arrow">PANAH</div>
            <div><strong>Garis Panah</strong><span>Arah urutan aliran eksekusi blok.</span></div>
          </div>
        </div>

        <div class="calc-card">
          <h3>Kalkulator Bantu Persen</h3>
          <div class="calc-inputs">
            <div class="field-group">
              <label for="calc-subtotal">Belanja (Rp)</label>
              <input id="calc-subtotal" class="text-input dark-input" type="number" min="0" step="500" value="${this.calcSubtotal}" />
            </div>
            <div class="field-group">
              <label for="calc-percent">Diskon (%)</label>
              <select id="calc-percent" class="text-input dark-input">
                <option value="0"${this.calcPercent === 0 ? ' selected' : ''}>0% (&lt; Rp25.000)</option>
                <option value="10"${this.calcPercent === 10 ? ' selected' : ''}>10% (&gt;= Rp25.000)</option>
                <option value="20"${this.calcPercent === 20 ? ' selected' : ''}>20% (&gt;= Rp50.000)</option>
              </select>
            </div>
          </div>
          <div class="calc-result" id="calc-result-readout" aria-live="polite">
            Diskon: ${fmt(this.calcSubtotal)} x ${this.calcPercent}% = <strong>${fmt(disk)}</strong><br/>
            Total Bayar: ${fmt(this.calcSubtotal)} - ${fmt(disk)} = <strong>${fmt(total)}</strong>
          </div>
        </div>
      `;

      const subEl = this.helpEl.querySelector('#calc-subtotal');
      const pctEl = this.helpEl.querySelector('#calc-percent');
      const outEl = this.helpEl.querySelector('#calc-result-readout');

      const updateCalc = () => {
        this.calcSubtotal = Math.max(0, Number(subEl.value) || 0);
        this.calcPercent = Number(pctEl.value) || 0;
        const d = Math.round(this.calcSubtotal * (this.calcPercent / 100));
        const t = this.calcSubtotal - d;
        outEl.innerHTML =
          `Diskon: ${fmt(this.calcSubtotal)} x ${this.calcPercent}% = <strong>${fmt(d)}</strong><br/>` +
          `Total Bayar: ${fmt(this.calcSubtotal)} - ${fmt(d)} = <strong>${fmt(t)}</strong>`;
      };

      if (subEl) subEl.addEventListener('input', updateCalc);
      if (pctEl) pctEl.addEventListener('change', updateCalc);
    }
  }

  AK.WorkbenchUI = WorkbenchUI;
})(window);
