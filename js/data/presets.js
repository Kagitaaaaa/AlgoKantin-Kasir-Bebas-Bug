(function initPresets(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function createCanonicalLogic() {
    return {
      totalBeforeDiscount: false,
      connectorMode: 'else_if', // 'else_if' | 'separate_if'
      branches: [
        {
          id: 'branch-1',
          threshold: 50000,
          operator: '>=',
          rate: 0.2,
          swapTrueFalse: false,
        },
        {
          id: 'branch-2',
          threshold: 25000,
          operator: '>=',
          rate: 0.1,
          swapTrueFalse: false,
        },
      ],
      elseRate: 0,
      totalFormula: 'subtotal - diskon',
      payment: {
        operator: '>=',
        swapTrueFalse: false,
      },
    };
  }

  // Jalur A starts with rumpang slots matching LKPD p. 26-27 so students practice filling them.
  function createJalurARumpangLogic() {
    return {
      totalBeforeDiscount: false,
      connectorMode: 'else_if',
      branches: [
        {
          id: 'branch-1',
          threshold: 50000,
          operator: '>',
          rate: 0.2,
          swapTrueFalse: false,
        },
        {
          id: 'branch-2',
          threshold: 25000,
          operator: '>=',
          rate: 0.1,
          swapTrueFalse: false,
        },
      ],
      elseRate: 0,
      totalFormula: 'subtotal - diskon',
      payment: {
        operator: '>=',
        swapTrueFalse: false,
      },
    };
  }

  function cloneLogic(logic) {
    return JSON.parse(JSON.stringify(logic));
  }

  // Direct student mission cases covering all 5 Modul Ajar bugs + Jalur C enrichment.
  const MISSION_CASES = [
    {
      id: 'misi_1_operator',
      number: 1,
      shortTitle: 'Kasus 1: Operator >',
      title: 'Kasus 1: Belanja Pas Rp50.000 Kok Cuma Diskon 10%?',
      badge: 'KASUS 1 / 6',
      track: 'B',
      demoCaseId: 5,
      impactCount: 15,
      story:
        'Dimas belanja tepat Rp50.000, tapi mesin memakai tanda > sehingga tidak masuk batas diskon 20% (rugi Rp5.000/pembeli; 15 pembeli = Rp75.000).',
      objective:
        'Ubah tanda > pada syarat 50000 menjadi >= lalu klik Uji 6 Nilai Batas sampai 6/6 Lulus.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.branches[0].operator = '>';
        return cfg;
      },
    },
    {
      id: 'misi_2_syarat_terbalik',
      number: 2,
      shortTitle: 'Kasus 2: Syarat Terbalik',
      title: 'Kasus 2: Belanja Rp60.000 Terjebak Diskon Kecil!',
      badge: 'KASUS 2 / 6',
      track: 'B',
      demoCaseId: 6,
      impactCount: 15,
      story:
        'Syarat >= 25000 ditaruh di atas >= 50000. Pembeli Rp60.000 langsung berhenti di diskon 10% (rugi Rp6.000/pembeli; 15 pembeli = Rp90.000).',
      objective:
        'Seret (drag & drop) blok syarat >= 50000 ke atas syarat >= 25000, lalu klik Uji 6 Nilai Batas.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.branches = [cfg.branches[1], cfg.branches[0]];
        return cfg;
      },
    },
    {
      id: 'misi_3_jika_terpisah',
      number: 3,
      shortTitle: 'Kasus 3: 2 JIKA Terpisah',
      title: 'Kasus 3: Diskon 20% Tertimpa Jadi 10%!',
      badge: 'KASUS 3 / 6',
      track: 'B',
      demoCaseId: 5,
      impactCount: 15,
      story:
        'Mesin memakai 2 blok JIKA terpisah. Diskon Rp10.000 langsung tertimpa (overwrite) menjadi Rp5.000 saat JIKA kedua dijalankan.',
      objective:
        'Klik pita JIKA TERPISAH agar berubah menjadi SELAIN ITU JIKA, lalu klik Uji 6 Nilai Batas.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.connectorMode = 'separate_if';
        return cfg;
      },
    },
    {
      id: 'misi_4_true_false',
      number: 4,
      shortTitle: 'Kasus 4: Jalur Tertukar',
      title: 'Kasus 4: Belanja Rp20.000 Malah Dapat Diskon!',
      badge: 'KASUS 4 / 6',
      track: 'B',
      demoCaseId: 1,
      impactCount: 15,
      story:
        'Panah Ya (True) dan Tidak (False) di cabang >= 25000 tertukar. Pembeli Rp20.000 diberi diskon 10% sehingga kantin rugi Rp30.000 per 15 pembeli.',
      objective:
        'Klik Tukar Ya/Tidak pada cabang syarat >= 25000, lalu klik Uji 6 Nilai Batas.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.branches[1].swapTrueFalse = true;
        return cfg;
      },
    },
    {
      id: 'misi_5_sekuensial',
      number: 5,
      shortTitle: 'Kasus 5: Urutan Terbalik',
      title: 'Kasus 5: Total Bayar Dihitung Sebelum Diskon!',
      badge: 'KASUS 5 / 6',
      track: 'B',
      demoCaseId: 5,
      impactCount: 15,
      story:
        'Blok totalBayar = subtotal - diskon diletakkan SEBELUM pengecekan diskon, sehingga potongan Rp10.000 belum sempat mengurangi tagihan.',
      objective:
        'Seret (drag & drop) blok biru totalBayar ke BAWAH blok percabangan diskon, lalu klik Uji 6 Nilai Batas.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.totalBeforeDiscount = true;
        return cfg;
      },
    },
    {
      id: 'misi_6_jalur_c',
      number: 6,
      shortTitle: 'Kasus 6: Cek Bayar (C)',
      title: 'Kasus 6 (Pengayaan): Uang Kurang Jadi Kembalian Minus!',
      badge: 'KASUS 6 / 6 (JALUR C)',
      track: 'C',
      demoCaseId: 7,
      impactCount: 15,
      story:
        'Pada cek kecukupan uangBayar >= totalBayar, jalur Ya/Tidak tertukar sehingga pembeli yang bayar Rp35.000 (tagihan Rp40.000) tercetak Kembalian -Rp5.000.',
      objective:
        'Klik Tukar Ya/Tidak pada blok JIKA (CEK BAYAR) uangBayar, lalu klik Uji 9 Nilai Batas.',
      buildLogic() {
        const cfg = createCanonicalLogic();
        cfg.payment.swapTrueFalse = true;
        return cfg;
      },
    },
  ];

  function getMissionsForTrack(track) {
    if (track === 'C') return MISSION_CASES.slice();
    return MISSION_CASES.filter((m) => m.track !== 'C');
  }

  function getMissionById(id) {
    return MISSION_CASES.find((m) => m.id === id) || MISSION_CASES[0];
  }

  function formatMissionObjective(mission, track) {
    if (!mission) return '';
    if (track === 'C' && mission.track !== 'C') {
      return mission.objective
        .replace(/Uji 6 Nilai Batas/g, 'Uji 9 Nilai Batas')
        .replace(/6\/6 Lulus/g, '9/9 Lulus');
    }
    return mission.objective;
  }

  AK.createCanonicalLogic = createCanonicalLogic;
  AK.createJalurARumpangLogic = createJalurARumpangLogic;
  AK.cloneLogic = cloneLogic;
  AK.MISSION_CASES = MISSION_CASES;
  AK.getMissionsForTrack = getMissionsForTrack;
  AK.getMissionById = getMissionById;
  AK.formatMissionObjective = formatMissionObjective;
})(window);
