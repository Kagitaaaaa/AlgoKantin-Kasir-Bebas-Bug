(function initTraceTable(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  class TraceTableUI {
    constructor(elements, handlers) {
      this.tbody = elements.tbody;
      this.staleNotice = elements.staleNotice;
      this.scoreEl = elements.scoreEl;
      this.cleanStampEl = elements.cleanStampEl;
      this.countLabelEl = elements.countLabelEl;
      this.handlers = handlers;
    }

    render(track, resultsById, selectedCaseId, isStale) {
      const fmt = AK.formatRp;
      const cases = AK.getCasesForTrack(track);
      let okCount = 0;
      let testedCount = 0;

      if (this.countLabelEl) {
        this.countLabelEl.textContent =
          track === 'C'
            ? 'Uji Nilai Batas (6 Diskon + 3 Cek Bayar)'
            : 'Uji 6 Nilai Batas (Trace Table)';
      }

      if (this.staleNotice) {
        this.staleNotice.hidden = !isStale;
      }

      const rowsHtml = cases
        .map((tc) => {
          const isPay = tc.kind === 'payment';
          const official = AK.computeOfficialResult(tc.subtotal, tc.uangBayar, isPay);
          const rec = resultsById[tc.id];
          if (rec) {
            testedCount += 1;
            if (rec.isOk) okCount += 1;
          }

          const inputCol = isPay
            ? `<strong class="trace-val">Bayar ${fmt(tc.uangBayar)}</strong><span class="trace-sub">Total Rp40.000 (Jalur C)</span>`
            : `<strong class="trace-val">${fmt(tc.subtotal)}</strong><span class="trace-sub">${esc(tc.reason)}</span>`;

          const expectedCol = isPay
            ? `<span class="trace-val">${esc(official.paymentText)}</span>`
            : `<span class="trace-val">${fmt(official.diskon)} / ${fmt(official.totalBayar)}</span>`;

          let actualCol = '<span class="trace-dash">-</span>';
          let statusHtml = '<span class="status-badge status-idle">BELUM</span>';

          if (rec) {
            actualCol = isPay
              ? `<span class="trace-val">${esc(rec.paymentText)}</span>`
              : `<span class="trace-val">${fmt(rec.diskon)} / ${fmt(rec.totalBayar)}</span>`;
            statusHtml = rec.isOk
              ? '<span class="status-badge status-ok">OK</span>'
              : '<span class="status-badge status-bug">BUG</span>';
          }

          const trClasses = [];
          if (selectedCaseId === tc.id) trClasses.push('row-selected');
          if (isPay) trClasses.push('row-jalur-c');

          return `
            <tr class="${trClasses.join(' ')}" data-case-id="${tc.id}">
              <td class="trace-num"><span class="trace-num-pill">${tc.id}</span></td>
              <td>${inputCol}</td>
              <td>${expectedCol}</td>
              <td>${actualCol}</td>
              <td>
                <div class="trace-action-row">
                  ${statusHtml}
                  <button type="button" class="btn btn-primary btn-sm" data-run-case="${tc.id}" aria-label="Jalankan uji nomor ${tc.id}">Uji</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-step-case="${tc.id}" aria-label="Step trace nomor ${tc.id}">Step</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      this.tbody.innerHTML = rowsHtml;

      const totalCases = cases.length;
      this.scoreEl.textContent = `Skor: ${okCount}/${totalCases} Lulus`;
      this.cleanStampEl.hidden = !(!isStale && testedCount === totalCases && okCount === totalCases);

      this.tbody.querySelectorAll('[data-run-case]').forEach((btn) => {
        btn.addEventListener('click', () => this.handlers.onRunCase(Number(btn.dataset.runCase)));
      });
      this.tbody.querySelectorAll('[data-step-case]').forEach((btn) => {
        btn.addEventListener('click', () => this.handlers.onStepCase(Number(btn.dataset.stepCase)));
      });
    }
  }

  AK.TraceTableUI = TraceTableUI;
})(window);
