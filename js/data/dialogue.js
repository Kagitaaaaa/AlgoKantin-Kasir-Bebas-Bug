(function initDialogue(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  // Localized string table separated from logic so reactions stay consistent and blameless.
  const STRINGS = {
    IDLE_PROMPT:
      'Antrean kantin siap dilayani. Pilih pembeli atau klik Jalankan 1 Pembeli untuk mengecek logika kasir.',
    RUNNING_STEP:
      'Mesin kasir sedang menelusuri blok logika langkah demi langkah...',
    OK_DISCOUNT_20:
      'Mantap! Belanja {subtotal}, dapat diskon 20% ({diskon}), bayar {totalBayar}. Pas!',
    OK_DISCOUNT_10:
      'Asyik, diskon 10% ({diskon}) sudah sesuai papan promo. Terima kasih!',
    OK_DISCOUNT_0:
      'Oke, belanja {subtotal} memang belum masuk batas promo. Total pas {totalBayar}.',
    OK_PAYMENT_EXACT:
      'Uang pas {uangBayar}, transaksi lancar tanpa kembalian. Mantap!',
    OK_PAYMENT_CHANGE:
      'Bayar {uangBayar}, dapat {paymentText}. Perhitungan kasir rapi!',
    OK_PAYMENT_SHORT:
      'Oh iya, uangku {uangBayar} masih kurang {paymentDiff}. Untung mesin kasir teliti!',

    BUG_SEQ_ORDER:
      'Lho, diskonnya tertulis {diskon}, tapi kok total bayarku tetap {totalBayar}?',
    BUG_COND_ORDER:
      'Wah, belanjaku {subtotal}, seharusnya 20%! Kok berhenti di diskon 10% saja?',
    BUG_OPERATOR:
      'Lho, belanjaku pas {subtotal}! Kata papan promo minimal {subtotal}, kok tidak masuk batas?',
    BUG_SEPARATE_IF:
      'Tadi di layar sempat muncul diskon 20%, kok tiba-tiba tertimpa jadi {diskon}?',
    BUG_SWAP_TF_DISCOUNT:
      'Eh, hasil ceknya False kok aku malah dapat diskon {diskon}? Nanti ibu kantin rugi lho!',
    BUG_SWAP_TF_PAYMENT:
      'Waduh, uangku cuma {uangBayar} untuk tagihan {totalBayar}, kok struk malah bilang {paymentText}?',
    BUG_PAYMENT_OP:
      'Uangku pas {uangBayar} untuk tagihan {totalBayar}, kok mesin bilang uang kurang?',
    BUG_GENERIC:
      'Sebentar, struk tertulis {totalBayar} (diskon {diskon}), beda dengan aturan promo kantin. Yuk kita cek bareng!',
  };

  function formatTemplate(id, vars) {
    let text = STRINGS[id] || STRINGS.BUG_GENERIC;
    Object.keys(vars || {}).forEach((key) => {
      text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), vars[key]);
    });
    return text;
  }

  function resolveBuyerDialogue(evalResult, analysis) {
    const fmt = AK.formatRp;
    const vars = {
      subtotal: fmt(evalResult.subtotal),
      diskon: fmt(evalResult.diskon),
      totalBayar: fmt(evalResult.totalBayar),
      uangBayar: evalResult.uangBayar !== null ? fmt(evalResult.uangBayar) : '-',
      paymentText: evalResult.paymentText || '-',
      paymentDiff: evalResult.paymentDiff !== null ? fmt(Math.abs(evalResult.paymentDiff)) : '-',
    };

    if (analysis.isOk) {
      if (evalResult.isJalurC && evalResult.uangBayar !== null) {
        if (evalResult.paymentStatus === 'KURANG') {
          return { lineId: 'OK_PAYMENT_SHORT', text: formatTemplate('OK_PAYMENT_SHORT', vars), mood: 'ok' };
        }
        if (evalResult.paymentDiff === 0) {
          return { lineId: 'OK_PAYMENT_EXACT', text: formatTemplate('OK_PAYMENT_EXACT', vars), mood: 'ok' };
        }
        return { lineId: 'OK_PAYMENT_CHANGE', text: formatTemplate('OK_PAYMENT_CHANGE', vars), mood: 'ok' };
      }
      if (evalResult.diskon >= evalResult.subtotal * 0.2 && evalResult.subtotal >= 50000) {
        return { lineId: 'OK_DISCOUNT_20', text: formatTemplate('OK_DISCOUNT_20', vars), mood: 'ok' };
      }
      if (evalResult.diskon > 0) {
        return { lineId: 'OK_DISCOUNT_10', text: formatTemplate('OK_DISCOUNT_10', vars), mood: 'ok' };
      }
      return { lineId: 'OK_DISCOUNT_0', text: formatTemplate('OK_DISCOUNT_0', vars), mood: 'ok' };
    }

    const primary = analysis.bugs[0];
    const codeToLine = {
      a_sequence: 'BUG_SEQ_ORDER',
      b_order: 'BUG_COND_ORDER',
      c_operator: 'BUG_OPERATOR',
      d_separate_if: 'BUG_SEPARATE_IF',
      e_swap_tf: 'BUG_SWAP_TF_DISCOUNT',
      e_swap_tf_pay: 'BUG_SWAP_TF_PAYMENT',
      c_operator_pay: 'BUG_PAYMENT_OP',
    };
    const lineId = (primary && codeToLine[primary.code]) || 'BUG_GENERIC';
    return { lineId, text: formatTemplate(lineId, vars), mood: 'bug' };
  }

  AK.DIALOGUE_STRINGS = STRINGS;
  AK.resolveBuyerDialogue = resolveBuyerDialogue;
})(window);
