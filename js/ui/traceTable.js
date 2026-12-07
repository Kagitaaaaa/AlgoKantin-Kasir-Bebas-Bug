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
      this.listEl = elements.listEl || elements.tbody;
      this.mobilePillEl = elements.mobilePillEl || null;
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
          track === 'C' ? 'Uji 9 Nilai Batas' : 'Uji 6 Nilai Batas';
      }

      if (this.staleNotice) {
        this.staleNotice.hidden = !isStale;
      }

      const cardsHtml = cases
        .map((tc) => {
          const isPay = tc.kind === 'payment';
          const official = AK.computeOfficialResult(tc.subtotal, tc.uangBayar, isPay);
          const rec = resultsById[tc.id];
          if (rec) {
            testedCount += 1;
            if (rec.isOk) okCount += 1;
          }

          const inputMain = isPay ? `Bayar ${fmt(tc.uangBayar)}` : fmt(tc.subtotal);
          const inputSub = isPay ? 'Tagihan Rp40.000 (Jalur C)' : tc.reason;

          const expectedText = isPay
            ? official.paymentText
            : `${fmt(official.diskon)} / ${fmt(official.totalBayar)}`;

          let actualText = '-';
          let actualStateClass = 'trace-dash';
          let statusHtml = '<span class="status-badge status-idle">BELUM</span>';

          if (rec) {
            actualText = isPay
              ? rec.paymentText
              : `${fmt(rec.diskon)} / ${fmt(rec.totalBayar)}`;
            actualStateClass = rec.isOk ? 'is-ok' : 'is-bug';
            statusHtml = rec.isOk
              ? '<span class="status-badge status-ok">OK</span>'
              : '<span class="status-badge status-bug">BUG</span>';
          }

          const cardClasses = ['trace-card'];
          if (selectedCaseId === tc.id) cardClasses.push('row-selected');
          if (isPay) cardClasses.push('row-jalur-c');

          return `
            <article class="${cardClasses.join(' ')}" role="listitem" data-case-id="${tc.id}">
              <div class="trace-card-head">
                <span class="trace-num-pill">#${tc.id}</span>
                <div class="trace-input-meta">
                  <strong class="trace-val">${esc(inputMain)}</strong>
                  <span class="trace-sub">${esc(inputSub)}</span>
                </div>
                ${statusHtml}
              </div>
              <div class="trace-compare-grid">
                <div class="trace-cell">
                  <span class="trace-cell-label">Resmi</span>
                  <span class="trace-cell-val">${esc(expectedText)}</span>
                </div>
                <div class="trace-cell">
                  <span class="trace-cell-label">Mesin</span>
                  <span class="trace-cell-val ${actualStateClass}">${esc(actualText)}</span>
                </div>
              </div>
              <div class="trace-card-actions">
                <button type="button" class="btn btn-primary btn-xs" data-run-case="${tc.id}" aria-label="Jalankan uji nomor ${tc.id}">Uji</button>
                <button type="button" class="btn btn-secondary btn-xs" data-step-case="${tc.id}" aria-label="Step trace nomor ${tc.id}">Step</button>
              </div>
            </article>
          `;
        })
        .join('');

      this.listEl.innerHTML = cardsHtml;

      const totalCases = cases.length;
      this.scoreEl.textContent = `Skor: ${okCount}/${totalCases} Lulus`;
      if (this.mobilePillEl) {
        this.mobilePillEl.textContent = `${okCount}/${totalCases}`;
      }
      this.cleanStampEl.hidden = !(!isStale && testedCount === totalCases && okCount === totalCases);

      this.listEl.querySelectorAll('[data-run-case]').forEach((btn) => {
        btn.addEventListener('click', () => this.handlers.onRunCase(Number(btn.dataset.runCase)));
      });
      this.listEl.querySelectorAll('[data-step-case]').forEach((btn) => {
        btn.addEventListener('click', () => this.handlers.onStepCase(Number(btn.dataset.stepCase)));
      });
    }
  }

  AK.TraceTableUI = TraceTableUI;
})(window);
