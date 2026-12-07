(function initEvaluator(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function compareOp(left, op, right) {
    switch (op) {
      case '>=': return left >= right;
      case '>': return left > right;
      case '<=': return left <= right;
      case '<': return left < right;
      default: return left >= right;
    }
  }

  function snapshotVars(state) {
    return {
      subtotal: state.subtotal,
      diskon: state.diskon,
      totalBayar: state.totalBayar,
      uangBayar: state.uangBayar,
      paymentText: state.paymentText,
    };
  }

  function evaluateFormula(formula, subtotal, diskon) {
    if (formula === 'subtotal + diskon') return subtotal + diskon;
    if (formula === 'diskon - subtotal') return diskon - subtotal;
    return subtotal - diskon;
  }

  // Evaluates the assembled block configuration faithfully and produces step-by-step trace events.
  function evaluateLogic(logicConfig, input) {
    const fmt = AK.formatRp;
    const subtotal = Math.max(0, Math.round(Number(input.subtotal) || 0));
    const isJalurC = Boolean(input.isJalurC);
    const hasPayment = isJalurC && input.uangBayar !== null && input.uangBayar !== undefined;
    const uangBayar = hasPayment ? Math.max(0, Math.round(Number(input.uangBayar) || 0)) : null;

    const state = {
      subtotal: null,
      diskon: 0,
      totalBayar: null,
      uangBayar: null,
      paymentEval: null,
      paymentStatus: null,
      paymentDiff: null,
      paymentText: null,
    };

    const steps = [];
    let overwriteEvent = null;

    function pushStep(step) {
      steps.push({
        index: steps.length,
        blockId: step.blockId,
        pseudoLineId: step.pseudoLineId,
        flowNodeId: step.flowNodeId,
        edgeTaken: step.edgeTaken || null,
        title: step.title,
        detail: step.detail,
        vars: snapshotVars(state),
        overwriteInfo: step.overwriteInfo || null,
      });
    }

    pushStep({
      blockId: 'blk-start',
      pseudoLineId: 'ps-start',
      flowNodeId: 'fl-start',
      title: 'MULAI',
      detail: 'Program kasir dimulai. Nilai awal diskon = Rp0.',
    });

    state.subtotal = subtotal;
    pushStep({
      blockId: 'blk-input-subtotal',
      pseudoLineId: 'ps-input-subtotal',
      flowNodeId: 'fl-input-subtotal',
      title: 'INPUT subtotal',
      detail: `Kasir memindai belanja pembeli: subtotal = ${fmt(subtotal)}.`,
    });

    function runTotalStep() {
      const prevDiskon = state.diskon;
      state.totalBayar = evaluateFormula(logicConfig.totalFormula, state.subtotal, state.diskon);
      const expr = logicConfig.totalFormula || 'subtotal - diskon';
      pushStep({
        blockId: 'blk-total',
        pseudoLineId: 'ps-total',
        flowNodeId: 'fl-total',
        title: `totalBayar = ${expr}`,
        detail:
          `Menghitung totalBayar dengan diskon saat ini (${fmt(prevDiskon)}): ` +
          `${fmt(state.subtotal)} - ${fmt(prevDiskon)} = ${fmt(state.totalBayar)}.`,
      });
    }

    if (logicConfig.totalBeforeDiscount) {
      runTotalStep();
    }

    const b1 = logicConfig.branches[0];
    const b2 = logicConfig.branches[1];
    const elseRate = Number(logicConfig.elseRate) || 0;

    // Evaluate Branch 1
    const cond1Raw = compareOp(state.subtotal, b1.operator, b1.threshold);
    const b1AppliesDiscount = b1.swapTrueFalse ? !cond1Raw : cond1Raw;

    pushStep({
      blockId: 'blk-branch-1',
      pseudoLineId: 'ps-b1-cond',
      flowNodeId: 'fl-b1-cond',
      edgeTaken: cond1Raw ? 'true' : 'false',
      title: `Cek Syarat 1: subtotal ${b1.operator} ${b1.threshold}`,
      detail:
        `Evaluasi ${state.subtotal} ${b1.operator} ${b1.threshold} menghasilkan ${cond1Raw ? 'True' : 'False'}.` +
        (b1.swapTrueFalse ? ' (Perhatian: jalur Ya/True dan Tidak/False sedang tertukar!)' : ''),
    });

    let branch1Applied = false;
    if (b1AppliesDiscount) {
      branch1Applied = true;
      state.diskon = Math.round(state.subtotal * b1.rate);
      pushStep({
        blockId: 'blk-branch-1-act',
        pseudoLineId: 'ps-b1-act',
        flowNodeId: 'fl-b1-act',
        edgeTaken: cond1Raw ? 'true' : 'false',
        title: `diskon = subtotal x ${b1.rate.toFixed(2)}`,
        detail: `Cabang 1 dijalankan: diskon diisi ${fmt(state.diskon)} (${Math.round(b1.rate * 100)}%).`,
      });
    }

    // Evaluate Branch 2: always runs if connectorMode === 'separate_if', otherwise only if Branch 1 did not take discount path.
    const shouldCheckBranch2 =
      logicConfig.connectorMode === 'separate_if' || !branch1Applied;

    if (shouldCheckBranch2) {
      const cond2Raw = compareOp(state.subtotal, b2.operator, b2.threshold);
      const b2AppliesDiscount = b2.swapTrueFalse ? !cond2Raw : cond2Raw;

      pushStep({
        blockId: 'blk-branch-2',
        pseudoLineId: 'ps-b2-cond',
        flowNodeId: 'fl-b2-cond',
        edgeTaken: cond2Raw ? 'true' : 'false',
        title:
          (logicConfig.connectorMode === 'separate_if' ? 'JIKA Terpisah 2: ' : 'SELAIN ITU JIKA: ') +
          `subtotal ${b2.operator} ${b2.threshold}`,
        detail:
          `Evaluasi ${state.subtotal} ${b2.operator} ${b2.threshold} menghasilkan ${cond2Raw ? 'True' : 'False'}.` +
          (b2.swapTrueFalse ? ' (Perhatian: jalur Ya/True dan Tidak/False sedang tertukar!)' : ''),
      });

      if (b2AppliesDiscount) {
        const prev = state.diskon;
        const next = Math.round(state.subtotal * b2.rate);
        const wasOverwritten =
          logicConfig.connectorMode === 'separate_if' && branch1Applied && prev !== next;
        state.diskon = next;
        const ovInfo = wasOverwritten ? { prevDiskon: prev, nextDiskon: next } : null;
        if (ovInfo) overwriteEvent = ovInfo;

        pushStep({
          blockId: 'blk-branch-2-act',
          pseudoLineId: 'ps-b2-act',
          flowNodeId: 'fl-b2-act',
          edgeTaken: cond2Raw ? 'true' : 'false',
          title: `diskon = subtotal x ${b2.rate.toFixed(2)}`,
          detail: wasOverwritten
            ? `TIMPA VARIABEL! Karena memakai 2 JIKA terpisah, diskon ${fmt(prev)} ditimpa menjadi ${fmt(next)}.`
            : `Cabang 2 dijalankan: diskon diisi ${fmt(next)} (${Math.round(b2.rate * 100)}%).`,
          overwriteInfo: ovInfo,
        });
      } else {
        const prev = state.diskon;
        const next = Math.round(state.subtotal * elseRate);
        const wasOverwritten =
          logicConfig.connectorMode === 'separate_if' && branch1Applied && prev !== next;
        state.diskon = next;
        const ovInfo = wasOverwritten ? { prevDiskon: prev, nextDiskon: next } : null;
        if (ovInfo) overwriteEvent = ovInfo;

        pushStep({
          blockId: 'blk-else-act',
          pseudoLineId: 'ps-else-act',
          flowNodeId: 'fl-else-act',
          edgeTaken: cond2Raw ? 'true' : 'false',
          title: `SELAIN ITU: diskon = ${elseRate === 0 ? '0' : `subtotal x ${elseRate.toFixed(2)}`}`,
          detail: wasOverwritten
            ? `TIMPA VARIABEL! Cabang SELAIN ITU pada JIKA kedua menimpa diskon ${fmt(prev)} menjadi ${fmt(next)}.`
            : `Masuk jalur SELAIN ITU: diskon = ${fmt(next)}.`,
          overwriteInfo: ovInfo,
        });
      }
    }

    if (!logicConfig.totalBeforeDiscount) {
      runTotalStep();
    }

    // Jalur C: check payment adequacy uangBayar vs totalBayar
    if (hasPayment) {
      state.uangBayar = uangBayar;
      pushStep({
        blockId: 'blk-input-pay',
        pseudoLineId: 'ps-input-pay',
        flowNodeId: 'fl-input-pay',
        title: 'INPUT uangBayar',
        detail: `Pembeli menyerahkan uang sebesar ${fmt(uangBayar)}.`,
      });

      const payCfg = logicConfig.payment || { operator: '>=', swapTrueFalse: false };
      const payCondRaw = compareOp(state.uangBayar, payCfg.operator, state.totalBayar);
      const takesChangeBranch = payCfg.swapTrueFalse ? !payCondRaw : payCondRaw;
      state.paymentEval = payCondRaw;

      pushStep({
        blockId: 'blk-pay-cond',
        pseudoLineId: 'ps-pay-cond',
        flowNodeId: 'fl-pay-cond',
        edgeTaken: payCondRaw ? 'true' : 'false',
        title: `JIKA uangBayar ${payCfg.operator} totalBayar`,
        detail:
          `Evaluasi ${state.uangBayar} ${payCfg.operator} ${state.totalBayar} menghasilkan ${payCondRaw ? 'True' : 'False'}.` +
          (payCfg.swapTrueFalse ? ' (Perhatian: jalur True/False cek uangBayar tertukar!)' : ''),
      });

      if (takesChangeBranch) {
        const kembalian = state.uangBayar - state.totalBayar;
        state.paymentStatus = 'KEMBALIAN';
        state.paymentDiff = kembalian;
        state.paymentText = `Kembalian ${fmt(kembalian)}`;
        pushStep({
          blockId: 'blk-pay-true',
          pseudoLineId: 'ps-pay-true',
          flowNodeId: 'fl-pay-true',
          edgeTaken: payCondRaw ? 'true' : 'false',
          title: 'kembalian = uangBayar - totalBayar',
          detail: `Cabang Kembalian dijalankan: ${fmt(state.uangBayar)} - ${fmt(state.totalBayar)} = ${fmt(kembalian)}.`,
        });
      } else {
        const kurang = state.totalBayar - state.uangBayar;
        state.paymentStatus = 'KURANG';
        state.paymentDiff = kurang;
        state.paymentText = `Uang Kurang ${fmt(kurang)}`;
        pushStep({
          blockId: 'blk-pay-false',
          pseudoLineId: 'ps-pay-false',
          flowNodeId: 'fl-pay-false',
          edgeTaken: payCondRaw ? 'true' : 'false',
          title: 'kurang = totalBayar - uangBayar',
          detail: `Cabang Uang Kurang dijalankan: ${fmt(state.totalBayar)} - ${fmt(state.uangBayar)} = ${fmt(kurang)}.`,
        });
      }
    }

    pushStep({
      blockId: 'blk-output',
      pseudoLineId: 'ps-output',
      flowNodeId: 'fl-output',
      title: 'TAMPILKAN Struk',
      detail:
        `Struk dicetak: Subtotal ${fmt(state.subtotal)}, Diskon ${fmt(state.diskon)}, Total Bayar ${fmt(state.totalBayar)}` +
        (state.paymentText ? `, ${state.paymentText}.` : '.'),
    });

    pushStep({
      blockId: 'blk-end',
      pseudoLineId: 'ps-end',
      flowNodeId: 'fl-end',
      title: 'SELESAI',
      detail: 'Eksekusi transaksi selesai.',
    });

    return {
      subtotal: state.subtotal,
      diskon: state.diskon,
      totalBayar: state.totalBayar,
      uangBayar: state.uangBayar,
      isJalurC: hasPayment,
      paymentEval: state.paymentEval,
      paymentStatus: state.paymentStatus,
      paymentDiff: state.paymentDiff,
      paymentText: state.paymentText,
      overwriteEvent,
      steps,
    };
  }

  AK.compareOp = compareOp;
  AK.evaluateLogic = evaluateLogic;
})(window);
