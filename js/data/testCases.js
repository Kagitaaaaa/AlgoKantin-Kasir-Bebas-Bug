(function initTestCases(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function formatRp(amount) {
    const num = Math.round(Number(amount) || 0);
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    return `${sign}Rp${abs.toLocaleString('id-ID')}`;
  }

  // Official canteen promo rules from Modul Ajar LKPD p. 25.
  function computeOfficialResult(subtotal, uangBayar = null, isJalurC = false) {
    const sub = Math.max(0, Math.round(Number(subtotal) || 0));
    let rate = 0;
    if (sub >= 50000) {
      rate = 0.2;
    } else if (sub >= 25000) {
      rate = 0.1;
    }
    const diskon = Math.round(sub * rate);
    const totalBayar = sub - diskon;
    const result = {
      subtotal: sub,
      discountRate: rate,
      diskon,
      totalBayar,
      uangBayar: isJalurC ? Math.round(Number(uangBayar) || 0) : null,
      paymentEval: null,
      paymentStatus: null,
      paymentDiff: null,
      paymentText: null,
    };

    if (isJalurC && uangBayar !== null && uangBayar !== undefined) {
      const pay = Math.round(Number(uangBayar) || 0);
      const cukup = pay >= totalBayar;
      result.paymentEval = cukup;
      if (cukup) {
        const kembalian = pay - totalBayar;
        result.paymentStatus = 'KEMBALIAN';
        result.paymentDiff = kembalian;
        result.paymentText = `Kembalian ${formatRp(kembalian)}`;
      } else {
        const kurang = totalBayar - pay;
        result.paymentStatus = 'KURANG';
        result.paymentDiff = kurang;
        result.paymentText = `Uang Kurang ${formatRp(kurang)}`;
      }
    }
    return result;
  }

  // Six mandatory Black-Box boundary tests synced with LKPD p. 27-28.
  const BASE_TEST_CASES = [
    {
      id: 1,
      kind: 'discount',
      subtotal: 20000,
      uangBayar: null,
      reason: 'Di bawah batas 10%',
      menu: 'Mie Ayam + Es Teh',
      foodIndex: 0,
      spriteId: 'student_01',
      buyerName: 'Aisyah',
    },
    {
      id: 2,
      kind: 'discount',
      subtotal: 24500,
      uangBayar: null,
      reason: 'Tepat di bawah 10%',
      menu: 'Nasi Goreng + Es Teh',
      foodIndex: 1,
      spriteId: 'student_02',
      buyerName: 'Nadia',
    },
    {
      id: 3,
      kind: 'discount',
      subtotal: 25000,
      uangBayar: null,
      reason: 'Tepat batas 10%',
      menu: 'Bakso Jumbo + Es Teh',
      foodIndex: 2,
      spriteId: 'student_03',
      buyerName: 'Bima',
    },
    {
      id: 4,
      kind: 'discount',
      subtotal: 49500,
      uangBayar: null,
      reason: 'Tepat di bawah 20%',
      menu: '2 Nasi Goreng + Es Teh',
      foodIndex: 3,
      spriteId: 'student_04',
      buyerName: 'Dimas',
    },
    {
      id: 5,
      kind: 'discount',
      subtotal: 50000,
      uangBayar: null,
      reason: 'Tepat batas 20%',
      menu: 'Paket Traktir 3 Porsi',
      foodIndex: 4,
      spriteId: 'student_01',
      buyerName: 'Aisyah',
    },
    {
      id: 6,
      kind: 'discount',
      subtotal: 60000,
      uangBayar: null,
      reason: 'Di atas batas 20%',
      menu: 'Paket Rame-Rame',
      foodIndex: 5,
      spriteId: 'student_02',
      buyerName: 'Nadia',
    },
  ];

  // Three Jalur C payment adequacy tests assuming totalBayar = Rp40.000 (from subtotal Rp50.000).
  const JALUR_C_TEST_CASES = [
    {
      id: 7,
      kind: 'payment',
      subtotal: 50000,
      uangBayar: 35000,
      reason: 'Uang kurang (Tagihan Rp40.000)',
      menu: 'Paket Traktir (Bayar Rp35.000)',
      foodIndex: 4,
      spriteId: 'student_03',
      buyerName: 'Bima',
    },
    {
      id: 8,
      kind: 'payment',
      subtotal: 50000,
      uangBayar: 40000,
      reason: 'Uang pas (Tagihan Rp40.000)',
      menu: 'Paket Traktir (Bayar Pas)',
      foodIndex: 4,
      spriteId: 'student_04',
      buyerName: 'Dimas',
    },
    {
      id: 9,
      kind: 'payment',
      subtotal: 50000,
      uangBayar: 50000,
      reason: 'Uang lebih (Tagihan Rp40.000)',
      menu: 'Paket Traktir (Bayar Rp50.000)',
      foodIndex: 4,
      spriteId: 'student_01',
      buyerName: 'Aisyah',
    },
  ];

  function getCasesForTrack(track) {
    return track === 'C'
      ? BASE_TEST_CASES.concat(JALUR_C_TEST_CASES)
      : BASE_TEST_CASES.slice();
  }

  function pickFoodIndexForSubtotal(subtotal) {
    if (subtotal >= 60000) return 5;
    if (subtotal >= 50000) return 4;
    if (subtotal >= 40000) return 3;
    if (subtotal >= 25000) return 2;
    if (subtotal >= 22000) return 1;
    return 0;
  }

  AK.formatRp = formatRp;
  AK.computeOfficialResult = computeOfficialResult;
  AK.BASE_TEST_CASES = BASE_TEST_CASES;
  AK.JALUR_C_TEST_CASES = JALUR_C_TEST_CASES;
  AK.getCasesForTrack = getCasesForTrack;
  AK.pickFoodIndexForSubtotal = pickFoodIndexForSubtotal;
})(window);
