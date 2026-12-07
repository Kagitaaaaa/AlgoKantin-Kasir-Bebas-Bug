(function initPseudocodeAndFlowchart(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function opSymbol(op) {
    if (op === '>=') return '>=';
    if (op === '<=') return '<=';
    return op;
  }

  // Generates standardized Indonesian pseudocode lines synced with Modul Ajar p. 27 & 29.
  function generatePseudocodeLines(logic, track) {
    const b1 = logic.branches[0];
    const b2 = logic.branches[1];
    const isJalurC = track === 'C';
    const elseRate = Number(logic.elseRate) || 0;
    const formula = logic.totalFormula || 'subtotal - diskon';
    const lines = [];

    lines.push({ id: 'ps-start', indent: 0, text: 'MULAI', type: 'terminator' });
    lines.push({ id: 'ps-input-subtotal', indent: 1, text: 'INPUT subtotal', type: 'io' });

    if (logic.totalBeforeDiscount) {
      lines.push({
        id: 'ps-total',
        indent: 1,
        text: `totalBayar = ${formula}   // dijalankan sebelum hitung diskon`,
        type: 'process',
      });
    }

    const b1CondText = b1.swapTrueFalse
      ? `JIKA subtotal ${opSymbol(b1.operator)} ${b1.threshold} MAKA   // [!] Jalur True/False tertukar`
      : `JIKA subtotal ${opSymbol(b1.operator)} ${b1.threshold} MAKA`;
    lines.push({ id: 'ps-b1-cond', indent: 1, text: b1CondText, type: 'decision' });

    if (b1.swapTrueFalse) {
      lines.push({ id: 'ps-b1-swap-note', indent: 2, text: '// Panah True dilewati, panah False masuk ke diskon:', type: 'comment' });
    }
    lines.push({
      id: 'ps-b1-act',
      indent: 2,
      text: `diskon = subtotal x ${b1.rate.toFixed(2)}`,
      type: 'process',
    });

    if (logic.connectorMode === 'separate_if') {
      lines.push({ id: 'ps-b1-end', indent: 1, text: 'AKHIR JIKA', type: 'decision' });
      const b2CondText = b2.swapTrueFalse
        ? `JIKA subtotal ${opSymbol(b2.operator)} ${b2.threshold} MAKA   // [!] JIKA terpisah + True/False tertukar`
        : `JIKA subtotal ${opSymbol(b2.operator)} ${b2.threshold} MAKA   // [!] JIKA terpisah`;
      lines.push({ id: 'ps-b2-cond', indent: 1, text: b2CondText, type: 'decision' });
    } else {
      const b2CondText = b2.swapTrueFalse
        ? `SELAIN ITU JIKA subtotal ${opSymbol(b2.operator)} ${b2.threshold} MAKA   // [!] Jalur True/False tertukar`
        : `SELAIN ITU JIKA subtotal ${opSymbol(b2.operator)} ${b2.threshold} MAKA`;
      lines.push({ id: 'ps-b2-cond', indent: 1, text: b2CondText, type: 'decision' });
    }

    lines.push({
      id: 'ps-b2-act',
      indent: 2,
      text: `diskon = subtotal x ${b2.rate.toFixed(2)}`,
      type: 'process',
    });
    lines.push({ id: 'ps-else', indent: 1, text: 'SELAIN ITU', type: 'decision' });
    lines.push({
      id: 'ps-else-act',
      indent: 2,
      text: elseRate === 0 ? 'diskon = 0' : `diskon = subtotal x ${elseRate.toFixed(2)}`,
      type: 'process',
    });
    lines.push({ id: 'ps-endif', indent: 1, text: 'AKHIR JIKA', type: 'decision' });

    if (!logic.totalBeforeDiscount) {
      lines.push({ id: 'ps-total', indent: 1, text: `totalBayar = ${formula}`, type: 'process' });
    }

    if (isJalurC) {
      const pay = logic.payment || { operator: '>=', swapTrueFalse: false };
      lines.push({ id: 'ps-input-pay', indent: 1, text: 'INPUT uangBayar', type: 'io' });
      lines.push({
        id: 'ps-pay-cond',
        indent: 1,
        text: `JIKA uangBayar ${opSymbol(pay.operator)} totalBayar MAKA` +
          (pay.swapTrueFalse ? '   // [!] Jalur True/False tertukar' : ''),
        type: 'decision',
      });
      lines.push({
        id: 'ps-pay-true',
        indent: 2,
        text: pay.swapTrueFalse
          ? 'kurang = totalBayar - uangBayar; TAMPILKAN "Uang Kurang", kurang'
          : 'kembalian = uangBayar - totalBayar; TAMPILKAN "Kembalian", kembalian',
        type: 'process',
      });
      lines.push({ id: 'ps-pay-else', indent: 1, text: 'SELAIN ITU', type: 'decision' });
      lines.push({
        id: 'ps-pay-false',
        indent: 2,
        text: pay.swapTrueFalse
          ? 'kembalian = uangBayar - totalBayar; TAMPILKAN "Kembalian", kembalian'
          : 'kurang = totalBayar - uangBayar; TAMPILKAN "Uang Kurang", kurang',
        type: 'process',
      });
      lines.push({ id: 'ps-pay-end', indent: 1, text: 'AKHIR JIKA', type: 'decision' });
    }

    lines.push({
      id: 'ps-output',
      indent: 1,
      text: isJalurC
        ? 'TAMPILKAN subtotal, diskon, totalBayar, statusBayar'
        : 'TAMPILKAN subtotal, diskon, totalBayar',
      type: 'io',
    });
    lines.push({ id: 'ps-end', indent: 0, text: 'SELESAI', type: 'terminator' });

    return lines;
  }

  function generatePseudocodePlainText(logic, track) {
    return generatePseudocodeLines(logic, track)
      .map((line) => `${'  '.repeat(line.indent)}${line.text}`)
      .join('\n');
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Renders crisp, spacious, beveled LKPD SVG Flowchart with spotless text placement & clickable interactive nodes.
  function renderFlowchartSVG(logic, track, activeFlowNodeId) {
    const b1 = logic.branches[0];
    const b2 = logic.branches[1];
    const isJalurC = track === 'C';
    const isSeparate = logic.connectorMode === 'separate_if';
    const W = 540;
    const CX = 178;
    const RX = 420;
    const FONT = 'Consolas, "Courier New", ui-monospace, monospace';
    let y = 20;
    const parts = [];

    function isAct(id) {
      return activeFlowNodeId && activeFlowNodeId === id;
    }

    function strokeFor(id, baseStroke) {
      return isAct(id) ? '#7DD3FC' : baseStroke;
    }

    function swFor(id) {
      return isAct(id) ? 4.5 : 3;
    }

    function filterAttr(id) {
      return isAct(id) ? ' filter="url(#fcActiveGlow)"' : '';
    }

    function badgeLabel(x, yPos, text, bg, fg, clickAttr) {
      const tw = Math.max(46, text.length * 8 + 16);
      const cls = clickAttr ? ' class="fc-svg-clickable"' : '';
      const attr = clickAttr ? ` ${clickAttr}` : '';
      parts.push(
        `<g${cls}${attr}>` +
          `<rect x="${x - tw / 2}" y="${yPos - 12}" width="${tw}" height="24" rx="12" fill="${bg}" stroke="#141820" stroke-width="2" />` +
          `<text x="${x}" y="${yPos + 1}" text-anchor="middle" dominant-baseline="middle" fill="${fg}" font-family="${FONT}" font-size="12" font-weight="700">${esc(text)}</text>` +
          `</g>`
      );
    }

    function arrow(x1, y1, x2, y2, active) {
      const col = active ? '#7DD3FC' : '#CBD5E1';
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${active ? 3.5 : 2.5}" marker-end="url(#${active ? 'fcArrowCyan' : 'fcArrow'})" />`
      );
    }

    function polyArrow(pts, active) {
      const col = active ? '#7DD3FC' : '#CBD5E1';
      parts.push(
        `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${active ? 3.5 : 2.5}" stroke-linejoin="round" marker-end="url(#${active ? 'fcArrowCyan' : 'fcArrow'})" />`
      );
    }

    function drawOval(id, label, cy) {
      parts.push(
        `<rect x="${CX - 76 + 3}" y="${cy + 3}" width="152" height="38" rx="19" fill="#0B1426" opacity="0.65" />` +
          `<rect x="${CX - 76}" y="${cy}" width="152" height="38" rx="19" fill="#FFF1F2" stroke="${strokeFor(id, '#DB2777')}" stroke-width="${swFor(id)}"${filterAttr(id)} />` +
          `<text x="${CX}" y="${cy + 20}" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-family="${FONT}" font-size="15" font-weight="700">${esc(label)}</text>`
      );
    }

    function drawParallelogram(id, label, cy, xCenter = CX, width = 224) {
      const hw = width / 2;
      const skew = 16;
      const shPts = `${xCenter - hw + skew + 4},${cy + 4} ${xCenter + hw + skew + 4},${cy + 4} ${xCenter + hw - skew + 4},${cy + 44} ${xCenter - hw - skew + 4},${cy + 44}`;
      const pts = `${xCenter - hw + skew},${cy} ${xCenter + hw + skew},${cy} ${xCenter + hw - skew},${cy + 40} ${xCenter - hw - skew},${cy + 40}`;
      parts.push(
        `<polygon points="${shPts}" fill="#0B1426" opacity="0.65" />` +
          `<polygon points="${pts}" fill="#4ADE80" stroke="${strokeFor(id, '#141820')}" stroke-width="${swFor(id)}" stroke-linejoin="round"${filterAttr(id)} />` +
          `<text x="${xCenter}" y="${cy + 21}" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-family="${FONT}" font-size="14" font-weight="700">${esc(label)}</text>`
      );
    }

    function drawProcess(id, label, cy, xCenter = CX, width = 200, opts = {}) {
      const hw = width / 2;
      const fill = opts.isElse ? '#143570' : '#1A61D5';
      const stroke = opts.warn ? '#F59E0B' : strokeFor(id, '#141820');
      const cls = opts.clickAction ? ' class="fc-svg-clickable"' : '';
      const attr = opts.clickAction ? ` data-flow-action="${opts.clickAction}"` : '';
      const title = opts.tooltip ? `<title>${esc(opts.tooltip)}</title>` : '';
      parts.push(
        `<g${cls}${attr}>${title}` +
          `<rect x="${xCenter - hw + 4}" y="${cy + 4}" width="${width}" height="42" rx="10" fill="#0B1426" opacity="0.65" />` +
          `<rect x="${xCenter - hw}" y="${cy}" width="${width}" height="42" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${swFor(id)}"${filterAttr(id)} />` +
          `<line x1="${xCenter - hw + 8}" y1="${cy + 4}" x2="${xCenter + hw - 8}" y2="${cy + 4}" stroke="#60A5FA" stroke-width="2" opacity="0.55" />` +
          `<text x="${xCenter}" y="${cy + 22}" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="${FONT}" font-size="13.5" font-weight="700">${esc(label)}</text>` +
          `</g>`
      );
    }

    function drawDiamond(id, line1, line2, cy, clickAction, idx) {
      const hw = 136;
      const hh = 46;
      const midY = cy + hh;
      const shPts = `${CX + 4},${cy + 4} ${CX + hw + 4},${midY + 4} ${CX + 4},${cy + hh * 2 + 4} ${CX - hw + 4},${midY + 4}`;
      const pts = `${CX},${cy} ${CX + hw},${midY} ${CX},${cy + hh * 2} ${CX - hw},${midY}`;
      const cls = clickAction ? ' class="fc-svg-clickable"' : '';
      const attr = clickAction ? ` data-flow-action="${clickAction}" data-index="${idx}"` : '';
      parts.push(
        `<g${cls}${attr}><title>Klik untuk ganti operator</title>` +
          `<polygon points="${shPts}" fill="#0B1426" opacity="0.65" />` +
          `<polygon points="${pts}" fill="#FACC15" stroke="${strokeFor(id, '#141820')}" stroke-width="${swFor(id)}" stroke-linejoin="round"${filterAttr(id)} />` +
          `<polyline points="${CX - hw + 14},${midY} ${CX},${cy + 7} ${CX + hw - 14},${midY}" fill="none" stroke="#FEF08A" stroke-width="2.5" />` +
          `<text x="${CX}" y="${midY - 8}" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-family="${FONT}" font-size="14" font-weight="700">${esc(line1)}</text>` +
          `<text x="${CX}" y="${midY + 13}" text-anchor="middle" dominant-baseline="middle" fill="#334155" font-family="${FONT}" font-size="11.5" font-weight="700">${esc(line2)}</text>` +
          `</g>`
      );
      return midY;
    }

    // 1. Start
    drawOval('fl-start', 'MULAI', y);
    arrow(CX, y + 38, CX, y + 64, isAct('fl-start'));
    y += 66;

    // 2. Input subtotal
    drawParallelogram('fl-input-subtotal', 'INPUT subtotal', y);
    arrow(CX, y + 40, CX, y + 68, isAct('fl-input-subtotal'));
    y += 70;

    // Optional early totalBayar (Bug Sekuensial Terbalik)
    if (logic.totalBeforeDiscount) {
      drawProcess('fl-total', `totalBayar = ${logic.totalFormula}`, y, CX, 268, {
        warn: true,
        clickAction: 'toggle-total-pos',
        tooltip: 'Klik untuk turunkan totalBayar ke bawah percabangan',
      });
      arrow(CX, y + 42, CX, y + 70, isAct('fl-total'));
      y += 72;
    }

    // 3. Decision 1
    const d1Mid = drawDiamond('fl-b1-cond', `subtotal ${b1.operator} ${b1.threshold}?`, 'Syarat 1 (klik ganti op)', y, 'cycle-op', 0);
    drawProcess('fl-b1-act', `diskon = ${Math.round(b1.rate * 100)}%`, d1Mid - 21, RX, 148, {
      warn: b1.swapTrueFalse,
    });
    arrow(CX + 136, d1Mid, RX - 74, d1Mid, isAct('fl-b1-act'));
    badgeLabel(
      CX + 150,
      d1Mid - 22,
      b1.swapTrueFalse ? 'Tidak!' : 'Ya',
      b1.swapTrueFalse ? '#B45309' : '#15803D',
      '#FFFFFF',
      'data-flow-action="swap-tf" data-index="0"'
    );

    const d2Y = y + 144;
    arrow(CX, y + 92, CX, d2Y - 2, isAct('fl-b2-cond'));
    badgeLabel(
      CX - 54,
      y + 116,
      b1.swapTrueFalse ? 'Ya!' : 'Tidak',
      b1.swapTrueFalse ? '#B45309' : '#1E3A6E',
      '#F8FAFC',
      'data-flow-action="swap-tf" data-index="0"'
    );

    // Connector toggle pill on vertical spine between Decision 1 & Decision 2
    badgeLabel(
      CX + 98,
      y + 116,
      isSeparate ? 'JIKA TERPISAH!' : 'SELAIN ITU JIKA',
      isSeparate ? '#B45309' : '#143570',
      isSeparate ? '#FFFFFF' : '#7DD3FC',
      'data-flow-action="toggle-connector"'
    );

    if (isSeparate) {
      polyArrow(`${RX},${d1Mid + 21} ${RX},${d2Y - 14} ${CX + 10},${d2Y - 14}`, isAct('fl-b2-cond'));
    }

    // 4. Decision 2
    y = d2Y;
    const d2Mid = drawDiamond(
      'fl-b2-cond',
      `subtotal ${b2.operator} ${b2.threshold}?`,
      isSeparate ? 'JIKA Terpisah 2 (klik op)' : 'Syarat 2 (klik ganti op)',
      y,
      'cycle-op',
      1
    );
    drawProcess('fl-b2-act', `diskon = ${Math.round(b2.rate * 100)}%`, d2Mid - 21, RX, 148, {
      warn: b2.swapTrueFalse,
    });
    arrow(CX + 136, d2Mid, RX - 74, d2Mid, isAct('fl-b2-act'));
    badgeLabel(
      CX + 150,
      d2Mid - 22,
      b2.swapTrueFalse ? 'Tidak!' : 'Ya',
      b2.swapTrueFalse ? '#B45309' : '#15803D',
      '#FFFFFF',
      'data-flow-action="swap-tf" data-index="1"'
    );

    const elseY = y + 134;
    arrow(CX, y + 92, CX, elseY - 2, isAct('fl-else-act'));
    badgeLabel(
      CX - 54,
      y + 112,
      b2.swapTrueFalse ? 'Ya!' : 'Tidak',
      b2.swapTrueFalse ? '#B45309' : '#1E3A6E',
      '#F8FAFC',
      'data-flow-action="swap-tf" data-index="1"'
    );

    // 5. Else process
    y = elseY;
    const elseText = (Number(logic.elseRate) || 0) === 0 ? 'diskon = 0' : `diskon = ${Math.round(logic.elseRate * 100)}%`;
    drawProcess('fl-else-act', elseText, y, CX, 174, { isElse: true });

    const mergeY = y + 72;
    arrow(CX, y + 42, CX, mergeY - 2, isAct('fl-else-act'));
    if (!isSeparate) {
      polyArrow(`${RX},${d1Mid + 21} ${RX + 94},${d1Mid + 21} ${RX + 94},${mergeY - 14} ${CX + 10},${mergeY - 14}`, false);
    }
    polyArrow(`${RX},${d2Mid + 21} ${RX},${mergeY - 14} ${CX + 10},${mergeY - 14}`, false);

    y = mergeY;

    // 6. Normal totalBayar (after discount)
    if (!logic.totalBeforeDiscount) {
      drawProcess('fl-total', `totalBayar = ${logic.totalFormula}`, y, CX, 268, {
        clickAction: 'toggle-total-pos',
        tooltip: 'Klik untuk naikkan totalBayar ke atas percabangan',
      });
      arrow(CX, y + 42, CX, y + 70, isAct('fl-total'));
      y += 72;
    }

    // 7. Jalur C Payment Branch
    if (isJalurC) {
      const pay = logic.payment || { operator: '>=', swapTrueFalse: false };
      drawParallelogram('fl-input-pay', 'INPUT uangBayar', y);
      arrow(CX, y + 40, CX, y + 68, isAct('fl-input-pay'));
      y += 70;

      const pMid = drawDiamond('fl-pay-cond', `uangBayar ${pay.operator} totalBayar?`, 'Cek Bayar (klik ganti op)', y, 'cycle-pay-op', 0);
      drawProcess('fl-pay-true', 'Kembalian = bayar-total', pMid - 21, RX, 198, { warn: pay.swapTrueFalse });
      arrow(CX + 136, pMid, RX - 99, pMid, isAct('fl-pay-true'));
      badgeLabel(
        CX + 148,
        pMid - 22,
        pay.swapTrueFalse ? 'Tidak!' : 'Ya',
        pay.swapTrueFalse ? '#B45309' : '#15803D',
        '#FFFFFF',
        'data-flow-action="swap-pay-tf"'
      );

      const pFalseY = y + 134;
      arrow(CX, y + 92, CX, pFalseY - 2, isAct('fl-pay-false'));
      badgeLabel(
        CX - 54,
        y + 112,
        pay.swapTrueFalse ? 'Ya!' : 'Tidak',
        pay.swapTrueFalse ? '#B45309' : '#1E3A6E',
        '#F8FAFC',
        'data-flow-action="swap-pay-tf"'
      );
      drawProcess('fl-pay-false', 'Uang Kurang = total-bayar', pFalseY, CX, 234, { isElse: true });

      const pMergeY = pFalseY + 72;
      arrow(CX, pFalseY + 42, CX, pMergeY - 2, isAct('fl-pay-false'));
      polyArrow(`${RX},${pMid + 21} ${RX},${pMergeY - 14} ${CX + 10},${pMergeY - 14}`, false);
      y = pMergeY;
    }

    // 8. Output & End
    drawParallelogram('fl-output', 'TAMPILKAN Struk', y);
    arrow(CX, y + 40, CX, y + 68, isAct('fl-output'));
    y += 70;

    drawOval('fl-end', 'SELESAI', y);
    const totalH = y + 56;

    return (
      `<svg class="flowchart-svg" viewBox="0 0 ${W} ${totalH}" width="${W}" height="${totalH}" role="group" aria-label="Diagram Flowchart Interaktif Algoritma Kasir">` +
      `<defs>` +
      `<marker id="fcArrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 Z" fill="#CBD5E1"/></marker>` +
      `<marker id="fcArrowCyan" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0,1 L8,4.5 L0,8 Z" fill="#7DD3FC"/></marker>` +
      `<filter id="fcActiveGlow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#7DD3FC" flood-opacity="0.95"/></filter>` +
      `</defs>` +
      parts.join('') +
      `</svg>`
    );
  }

  AK.generatePseudocodeLines = generatePseudocodeLines;
  AK.generatePseudocodePlainText = generatePseudocodePlainText;
  AK.renderFlowchartSVG = renderFlowchartSVG;
})(window);
