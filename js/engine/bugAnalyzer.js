(function initBugAnalyzer(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function analyzeExecution(logicConfig, evalResult, options = {}) {
    const fmt = AK.formatRp;
    const official = AK.computeOfficialResult(
      evalResult.subtotal,
      evalResult.uangBayar,
      evalResult.isJalurC
    );

    const discountMismatch =
      evalResult.diskon !== official.diskon || evalResult.totalBayar !== official.totalBayar;
    const paymentMismatch =
      evalResult.isJalurC &&
      (evalResult.paymentStatus !== official.paymentStatus ||
        evalResult.paymentDiff !== official.paymentDiff);

    const isOk = !discountMismatch && !paymentMismatch;
    const bugs = [];

    if (!isOk) {
      const b1 = logicConfig.branches[0];
      const b2 = logicConfig.branches[1];

      // Bug (a): sequential order reversed
      if (logicConfig.totalBeforeDiscount && evalResult.totalBayar !== evalResult.subtotal - evalResult.diskon) {
        bugs.push({
          code: 'a_sequence',
          label: 'Bug (a): Urutan Sekuensial Terbalik',
          hint:
            'Mesin menghitung totalBayar = subtotal - diskon sebelum blok JIKA selesai mencari diskon. Pindahkan blok totalBayar ke bawah percabangan diskon.',
        });
      }

      // Bug (d): two separate IF blocks overwriting diskon
      if (logicConfig.connectorMode === 'separate_if' && evalResult.overwriteEvent) {
        const ov = evalResult.overwriteEvent;
        bugs.push({
          code: 'd_separate_if',
          label: 'Bug (d): Dua Blok JIKA Terpisah (Overwrite)',
          hint:
            `Variabel diskon sempat terisi ${fmt(ov.prevDiskon)}, lalu tertimpa blok JIKA kedua menjadi ${fmt(ov.nextDiskon)}. Ganti sambungan cabang 2 menjadi SELAIN ITU JIKA.`,
        });
      }

      // Bug (b): threshold order reversed (25000 checked above 50000)
      if (b1.threshold < b2.threshold && evalResult.subtotal >= b2.threshold) {
        bugs.push({
          code: 'b_order',
          label: 'Bug (b): Urutan Syarat Terbalik',
          hint:
            `Belanja ${fmt(evalResult.subtotal)} sudah lolos di syarat pertama (${b1.operator} ${b1.threshold}), sehingga berhenti sebelum cabang ${b2.threshold}. Klik Tukar Urutan Syarat agar batas tertinggi dicek lebih dulu.`,
        });
      }

      // Bug (e): True/False paths swapped on discount branches
      if ((b1.swapTrueFalse || b2.swapTrueFalse) && discountMismatch) {
        bugs.push({
          code: 'e_swap_tf',
          label: 'Bug (e): Jalur True/False Tertukar',
          hint:
            'Arah cabang Ya (True) dan Tidak (False) pada blok Decision sedang terbalik, sehingga hasil False malah menjalankan potongan diskon (atau sebaliknya). Klik Tukar True/False untuk meluruskan panah.',
        });
      }

      // Bug (c): wrong boundary operator (> vs >=, or <= / <)
      const hasWrongDiscountOp = b1.operator !== '>=' || b2.operator !== '>=';
      if (hasWrongDiscountOp && discountMismatch) {
        bugs.push({
          code: 'c_operator',
          label: 'Bug (c): Salah Operator Batas',
          hint:
            `Frasa "minimal ${fmt(evalResult.subtotal === 25000 ? 25000 : 50000)}" berarti angka batas ikut masuk promo. Bandingkan hasil tanda ${b1.operator} dengan >=.`,
        });
      }

      // Jalur C payment bugs
      if (paymentMismatch) {
        const payCfg = logicConfig.payment || { operator: '>=', swapTrueFalse: false };
        if (payCfg.swapTrueFalse) {
          bugs.push({
            code: 'e_swap_tf_pay',
            label: 'Bug (e) Jalur C: Jalur True/False uangBayar Tertukar',
            hint:
              'Cabang Ya (True) dan Tidak (False) pada cek uangBayar tertukar. Akibatnya uang kurang malah dihitung sebagai kembalian negatif. Klik Tukar True/False pada blok cek uangBayar.',
          });
        } else if (payCfg.operator !== '>=') {
          bugs.push({
            code: 'c_operator_pay',
            label: 'Bug (c) Jalur C: Salah Operator Cek uangBayar',
            hint:
              `Pembayaran uang pas (${fmt(evalResult.uangBayar)} untuk total ${fmt(evalResult.totalBayar)}) seharusnya diterima. Ubah operator cek uangBayar dari ${payCfg.operator} ke >=.`,
          });
        }
      }

      if (bugs.length === 0) {
        bugs.push({
          code: 'formula_or_rate',
          label: 'Perbedaan Rumus atau Persentase Diskon',
          hint:
            `Periksa kembali batas nominal (${b1.threshold}, ${b2.threshold}), persentase diskon (20% dan 10%), serta rumus totalBayar = subtotal - diskon.`,
        });
      }
    }

    const totalDiff = evalResult.totalBayar - official.totalBayar;
    const absDiff = Math.abs(totalDiff);
    const impactBuyers = options.impactCount || 15;
    let lossSide = 'none';
    let lossLabel = 'Tidak ada selisih rupiah.';

    if (totalDiff > 0) {
      lossSide = 'pembeli';
      lossLabel = `Pembeli membayar lebih mahal ${fmt(absDiff)} dari aturan resmi.`;
    } else if (totalDiff < 0) {
      lossSide = 'kantin';
      lossLabel = `Kantin menanggung rugi ${fmt(absDiff)} karena diskon berlebih.`;
    } else if (paymentMismatch) {
      lossSide = 'transaksi';
      lossLabel = `Status pembayaran keliru: mesin menampilkan "${evalResult.paymentText}", seharusnya "${official.paymentText}".`;
    }

    return {
      isOk,
      official,
      discountMismatch,
      paymentMismatch,
      bugs,
      totalDiff,
      absDiff,
      lossSide,
      lossLabel,
      impactBuyers,
      projectedLoss: absDiff * impactBuyers,
    };
  }

  AK.analyzeExecution = analyzeExecution;
})(window);
