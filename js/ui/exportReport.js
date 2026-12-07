(function initExportReport(global) {
  const AK = (global.AlgoKantin = global.AlgoKantin || {});

  function cleanGroupTag(groupNumber) {
    const cleaned = String(groupNumber || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    return cleaned || '1';
  }

  function formatMembersSummary(profile) {
    const raw = String((profile && profile.members) || '').trim();
    if (!raw) return '-';
    return raw
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');
  }

  function formatDebugSummary(notes) {
    const parts = [];
    if (notes.failedData) parts.push(`Gagal: ${notes.failedData}`);
    if (notes.bugCause) parts.push(`Penyebab: ${notes.bugCause}`);
    if (notes.fixSteps) parts.push(`Perbaikan: ${notes.fixSteps}`);
    return parts.length > 0 ? parts.join(' ; ') : '-';
  }

  // Builds one unified structured dataset reused across PNG, PDF, CSV, TSV, and Google Sheets.
  function buildReportDataset(ctxState) {
    const fmt = AK.formatRp;
    const track = ctxState.track;
    const cases = AK.getCasesForTrack(track);
    const results = ctxState.resultsById || {};
    const profile = ctxState.profile;
    const timestamp = new Date().toISOString();
    const pseudocode = AK.generatePseudocodePlainText(ctxState.logic, track);

    let okCount = 0;
    let testedCount = 0;

    const rows = cases.map((tc) => {
      const isPay = tc.kind === 'payment';
      const official = AK.computeOfficialResult(tc.subtotal, tc.uangBayar, isPay);
      const rec = results[tc.id];
      if (rec) {
        testedCount += 1;
        if (rec.isOk) okCount += 1;
      }

      const simSummary = rec
        ? isPay
          ? `${rec.paymentEval ? 'True' : 'False'} | ${rec.paymentText}`
          : `Diskon ${fmt(rec.diskon)} | Total ${fmt(rec.totalBayar)}`
        : 'Belum diuji';

      const statusText = rec ? (rec.isOk ? 'OK' : 'BUG') : 'BELUM';

      return {
        no: tc.id,
        kind: tc.kind,
        reason: tc.reason,
        subtotal: tc.subtotal,
        uangBayar: tc.uangBayar,
        officialDiskon: official.diskon,
        officialTotal: official.totalBayar,
        officialPayment: official.paymentText || '-',
        simDiskon: rec ? rec.diskon : null,
        simTotal: rec ? rec.totalBayar : null,
        simSummary,
        status: statusText,
      };
    });

    const totalCases = cases.length;
    const allClean = !ctxState.isStale && testedCount === totalCases && okCount === totalCases;
    const scoreText = `${okCount}/${totalCases}`;
    const completedMissions = Array.isArray(ctxState.completedMissions) ? ctxState.completedMissions : [];
    const totalMissions = (AK.MISSION_CASES && AK.MISSION_CASES.length) || 6;
    const missionSummary = `${completedMissions.length}/${totalMissions} Kasus`;

    const sheetRows = rows.map((r) => ({
      Timestamp: timestamp,
      Kelompok: `Kelompok ${cleanGroupTag(profile.groupNumber)} (${profile.className || 'X PPLG'})`,
      Nama_Anggota: formatMembersSummary(profile),
      Jalur: `Jalur ${track} (${missionSummary})`,
      No_Uji: r.no,
      Input_Subtotal: r.subtotal,
      Input_UangBayar: r.uangBayar !== null ? r.uangBayar : '-',
      Diskon_Resmi: r.officialDiskon,
      Total_Resmi: r.kind === 'payment' ? r.officialPayment : r.officialTotal,
      Hasil_Simulasi: r.simSummary,
      Status_OK_BUG: r.status,
      Total_Skor: scoreText,
      Catatan_Debugging: formatDebugSummary(profile.debugNotes),
    }));

    return {
      timestamp,
      groupTag: cleanGroupTag(profile.groupNumber),
      profile,
      track,
      missionSummary,
      completedMissions,
      pseudocode,
      rows,
      sheetRows,
      okCount,
      testedCount,
      totalCases,
      scoreText,
      allClean,
      isStale: Boolean(ctxState.isStale),
    };
  }

  function triggerDownload(blobOrDataUrl, filename) {
    const a = document.createElement('a');
    let objectUrl = null;
    if (typeof blobOrDataUrl === 'string') {
      a.href = blobOrDataUrl;
    } else {
      objectUrl = URL.createObjectURL(blobOrDataUrl);
      a.href = objectUrl;
    }
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (objectUrl) {
      global.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '-').split(/\s+/);
    const lines = [];
    let current = '';
    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    return lines.length > 0 ? lines : ['-'];
  }

  // Renders crisp 1400x920 LMS evidence card directly onto an untainted canvas (works online & file:///).
  function exportPng(dataset) {
    const fmt = AK.formatRp;
    const W = 1400;
    const H = 920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Outer RPG frame
    ctx.fillStyle = '#0D264C';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1A61D5';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Header Bar
    ctx.fillStyle = '#1A61D5';
    ctx.fillRect(24, 24, W - 48, 86);
    ctx.strokeStyle = '#141820';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, 86);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "IBM Plex Mono", monospace';
    ctx.fillText('ALGOKANTIN: KASIR BEBAS BUG', 46, 62);
    ctx.fillStyle = '#D9E8F7';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Bukti Portofolio Simulasi LMS | SMK Negeri 2 Surakarta | Dasar-Dasar PPLG (Kelas X / Fase E)`,
      46,
      90
    );

    // Status Stamp top-right
    const stampBg = dataset.allClean ? '#15803D' : '#B45309';
    const stampText = dataset.allClean ? 'KASIR BEBAS BUG!' : `SKOR ${dataset.scoreText}`;
    ctx.fillStyle = stampBg;
    ctx.fillRect(W - 310, 40, 260, 52);
    ctx.strokeStyle = '#141820';
    ctx.lineWidth = 3;
    ctx.strokeRect(W - 310, 40, 260, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "IBM Plex Mono", monospace';
    ctx.fillText(stampText, W - 180, 73);
    ctx.textAlign = 'left';

    // Identity Strip
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(24, 124, W - 48, 74);
    ctx.strokeStyle = '#141820';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 124, W - 48, 74);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Kelompok ${dataset.groupTag} | Kelas: ${dataset.profile.className || 'X PPLG'} | Jalur ${dataset.track} | Tanggal: ${dataset.profile.date || '-'}`,
      42,
      154
    );
    ctx.font = '15px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#1E293B';
    ctx.fillText(`Anggota Kelompok: ${formatMembersSummary(dataset.profile)}`, 42, 182);

    // Left Box: Pseudocode
    const lx = 24;
    const ly = 214;
    const lw = 510;
    const lh = 486;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = '#1A61D5';
    ctx.lineWidth = 3;
    ctx.strokeRect(lx, ly, lw, lh);

    ctx.fillStyle = '#1A61D5';
    ctx.fillRect(lx, ly, lw, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.fillText('PSEUDOCODE RAKITAN KELOMPOK', lx + 16, ly + 25);

    ctx.fillStyle = '#0F172A';
    ctx.font = '14px "IBM Plex Mono", monospace';
    const pLines = dataset.pseudocode.split('\n');
    pLines.slice(0, 22).forEach((line, idx) => {
      ctx.fillText(`${String(idx + 1).padStart(2, ' ')}  ${line.slice(0, 52)}`, lx + 14, ly + 62 + idx * 19);
    });

    // Right Box: Trace Table
    const rx = 550;
    const ry = 214;
    const rw = W - rx - 24;
    const rh = 486;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#1A61D5';
    ctx.lineWidth = 3;
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.fillStyle = '#1A61D5';
    ctx.fillRect(rx, ry, rw, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px "IBM Plex Mono", monospace';
    ctx.fillText(`TRACE TABLE BLACK-BOX (${dataset.scoreText} OK)`, rx + 16, ry + 25);

    // Table headers
    const cols = [rx + 12, rx + 52, rx + 250, rx + 470, rx + 725];
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(rx + 2, ry + 38, rw - 4, 34);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 14px "IBM Plex Mono", monospace';
    ctx.fillText('No', cols[0], ry + 60);
    ctx.fillText('Input Uji', cols[1], ry + 60);
    ctx.fillText('Harapan Resmi', cols[2], ry + 60);
    ctx.fillText('Hasil Simulasi', cols[3], ry + 60);
    ctx.fillText('Status', cols[4], ry + 60);

    dataset.rows.forEach((r, idx) => {
      const rowY = ry + 72 + idx * 44;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F1F6FC';
        ctx.fillRect(rx + 2, rowY, rw - 4, 44);
      }
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx + 2, rowY + 44);
      ctx.lineTo(rx + rw - 2, rowY + 44);
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '13.5px "IBM Plex Mono", monospace';
      ctx.fillText(String(r.no), cols[0], rowY + 27);
      const inText = r.kind === 'payment' ? `Bayar ${fmt(r.uangBayar)}` : fmt(r.subtotal);
      const expText =
        r.kind === 'payment'
          ? r.officialPayment
          : `${fmt(r.officialDiskon)} / ${fmt(r.officialTotal)}`;
      const actText =
        r.status === 'BELUM'
          ? 'Belum diuji'
          : r.kind === 'payment'
            ? r.simSummary.split('|')[1].trim()
            : `${fmt(r.simDiskon)} / ${fmt(r.simTotal)}`;

      ctx.fillText(inText, cols[1], rowY + 27);
      ctx.fillText(expText.slice(0, 24), cols[2], rowY + 27);
      ctx.fillText(actText.slice(0, 26), cols[3], rowY + 27);

      const badgeColor =
        r.status === 'OK' ? '#15803D' : r.status === 'BUG' ? '#B45309' : '#475569';
      ctx.fillStyle = badgeColor;
      ctx.fillRect(cols[4], rowY + 10, 74, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(r.status, cols[4] + 37, rowY + 27);
      ctx.textAlign = 'left';
    });

    // Bottom Box: Catatan Debugging Jujur
    const by = 716;
    const bh = 176;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(24, by, W - 48, bh);
    ctx.strokeStyle = '#1A61D5';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, by, W - 48, bh);

    ctx.fillStyle = '#0D264C';
    ctx.fillRect(24, by, W - 48, 34);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = 'bold 15px "IBM Plex Mono", monospace';
    ctx.fillText('CATATAN DEBUGGING JUJUR (BLAMELESS DEBUGGING - LKPD HLM. 28)', 40, by + 22);

    ctx.fillStyle = '#0F172A';
    ctx.font = '15px monospace';
    const notes = dataset.profile.debugNotes;
    const noteLines = [
      `Data uji yang sempat gagal: ${notes.failedData || '(Tidak ada galat / belum diisi)'}`,
      `Penyebab galat logika: ${notes.bugCause || '-'}`,
      `Langkah perbaikan yang dilakukan: ${notes.fixSteps || '-'}`,
    ];
    let ny = by + 62;
    noteLines.forEach((line) => {
      wrapLines(ctx, line, W - 92).slice(0, 2).forEach((wl) => {
        ctx.fillText(wl, 40, ny);
        ny += 22;
      });
    });

    const filename = `Simulasi_Kelompok${dataset.groupTag}.png`;
    triggerDownload(canvas.toDataURL('image/png'), filename);
    return filename;
  }

  // Wraps an A4 canvas JPEG inside a standards-compliant PDF 1.4 binary with zero CDN dependencies.
  function buildSinglePagePdfFromJpeg(jpegDataUrl, imgWidth, imgHeight) {
    const base64 = jpegDataUrl.split(',')[1];
    const rawStr = global.atob(base64);
    const jpegBytes = new Uint8Array(rawStr.length);
    for (let i = 0; i < rawStr.length; i += 1) {
      jpegBytes[i] = rawStr.charCodeAt(i);
    }

    const pageW = 595.28;
    const pageH = 841.89;
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let cursor = 0;

    function pushBytes(arr) {
      chunks.push(arr);
      cursor += arr.length;
    }

    function pushStr(str) {
      pushBytes(enc.encode(str));
    }

    function startObj(id) {
      offsets[id] = cursor;
      pushStr(`${id} 0 obj\n`);
    }

    pushStr('%PDF-1.4\n');
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    // 1: Catalog
    startObj(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // 2: Pages
    startObj(2);
    pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    // 3: Page (A4 portrait)
    startObj(3);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    // 4: JPEG Image XObject
    startObj(4);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // 5: Page Content Stream drawing image full bleed A4
    const streamCmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    const streamBytes = enc.encode(streamCmd);
    startObj(5);
    pushStr(`<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('endstream\nendobj\n');

    const xrefPos = cursor;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (let id = 1; id <= 5; id += 1) {
      pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  // Renders clean print-ready A4 portrait report (1240x1754) and downloads genuine PDF.
  function exportPdf(dataset) {
    const fmt = AK.formatRp;
    const W = 1240;
    const H = 1754;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Header Banner
    ctx.fillStyle = '#0D264C';
    ctx.fillRect(48, 48, W - 96, 120);
    ctx.fillStyle = '#1A61D5';
    ctx.fillRect(48, 160, W - 96, 10);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px "IBM Plex Mono", monospace';
    ctx.fillText('LAPORAN SIMULASI ALGOKANTIN', 76, 100);
    ctx.fillStyle = '#D9E8F7';
    ctx.font = '18px "IBM Plex Mono", monospace';
    ctx.fillText('SMK Negeri 2 Surakarta | Dasar-Dasar PPLG (Kelas X / Fase E)', 76, 136);

    const badgeBg = dataset.allClean ? '#15803D' : '#B45309';
    ctx.fillStyle = badgeBg;
    ctx.fillRect(W - 310, 74, 232, 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "IBM Plex Mono", monospace';
    ctx.fillText(dataset.allClean ? 'BEBAS BUG (100%)' : `SKOR ${dataset.scoreText}`, W - 194, 108);
    ctx.textAlign = 'left';

    // Section 1: Identity & Members
    let y = 205;
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(48, y, W - 96, 38);
    ctx.fillStyle = '#0D264C';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText('1. IDENTITAS & ANGGOTA KELOMPOK', 64, y + 25);
    y += 56;

    ctx.fillStyle = '#0F172A';
    ctx.font = '17px "IBM Plex Mono", monospace';
    ctx.fillText(`Nomor Kelompok : Kelompok ${dataset.groupTag}`, 64, y);
    ctx.fillText(`Kelas / Jalur  : ${dataset.profile.className || 'X PPLG'} / Jalur ${dataset.track}`, 560, y);
    y += 30;
    ctx.fillText(`Tanggal Uji    : ${dataset.profile.date || '-'}`, 64, y);
    ctx.fillText(`Skor Uji Batas : ${dataset.scoreText} (${dataset.allClean ? 'LULUS' : 'PERLU PERBAIKAN'})`, 560, y);
    y += 34;

    ctx.font = '16px monospace';
    const memberLines = wrapLines(ctx, `Nama Anggota   : ${formatMembersSummary(dataset.profile)}`, W - 128);
    memberLines.slice(0, 2).forEach((line) => {
      ctx.fillText(line, 64, y);
      y += 26;
    });

    // Section 2: Pseudocode
    y += 42;
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(48, y, W - 96, 38);
    ctx.fillStyle = '#0D264C';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText('2. PSEUDOCODE HASIL RAKITAN KELOMPOK', 64, y + 25);
    y += 48;

    const pLines = dataset.pseudocode.split('\n');
    const pBoxH = Math.max(220, pLines.length * 22 + 24);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(48, y, W - 96, pBoxH);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, y, W - 96, pBoxH);

    ctx.fillStyle = '#0F172A';
    ctx.font = '15px "IBM Plex Mono", monospace';
    pLines.forEach((line, idx) => {
      ctx.fillText(`${String(idx + 1).padStart(2, ' ')}  ${line}`, 64, y + 28 + idx * 22);
    });
    y += pBoxH + 28;

    // Section 3: Trace Table
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(48, y, W - 96, 38);
    ctx.fillStyle = '#0D264C';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText(`3. HASIL PENGUJIAN BLACK-BOX (${dataset.totalCases} NILAI BATAS)`, 64, y + 25);
    y += 46;

    const colX = [60, 112, 340, 620, 995];
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(48, y, W - 96, 36);
    ctx.strokeStyle = '#0F172A';
    ctx.strokeRect(48, y, W - 96, 36);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 15px "IBM Plex Mono", monospace';
    ctx.fillText('No', colX[0], y + 24);
    ctx.fillText('Input Uji', colX[1], y + 24);
    ctx.fillText('Harapan Resmi', colX[2], y + 24);
    ctx.fillText('Hasil Simulasi', colX[3], y + 24);
    ctx.fillText('Status', colX[4], y + 24);
    y += 36;

    dataset.rows.forEach((row, idx) => {
      const rh = 42;
      ctx.fillStyle = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(48, y, W - 96, rh);
      ctx.strokeStyle = '#CBD5E1';
      ctx.strokeRect(48, y, W - 96, rh);

      ctx.fillStyle = '#0F172A';
      ctx.font = '14.5px "IBM Plex Mono", monospace';
      ctx.fillText(String(row.no), colX[0], y + 26);
      const inTxt = row.kind === 'payment' ? `Bayar ${fmt(row.uangBayar)}` : fmt(row.subtotal);
      const expTxt =
        row.kind === 'payment'
          ? row.officialPayment
          : `${fmt(row.officialDiskon)} / ${fmt(row.officialTotal)}`;
      const actTxt =
        row.status === 'BELUM'
          ? 'Belum diuji'
          : row.kind === 'payment'
            ? row.simSummary
            : `${fmt(row.simDiskon)} / ${fmt(row.simTotal)}`;

      ctx.fillText(inTxt, colX[1], y + 26);
      ctx.fillText(expTxt, colX[2], y + 26);
      ctx.fillText(actTxt.slice(0, 34), colX[3], y + 26);

      const sCol = row.status === 'OK' ? '#15803D' : row.status === 'BUG' ? '#B45309' : '#475569';
      ctx.fillStyle = sCol;
      ctx.fillRect(colX[4], y + 8, 92, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = 'bold 14px "IBM Plex Mono", monospace';
      ctx.fillText(row.status, colX[4] + 46, y + 26);
      ctx.textAlign = 'left';
      y += rh;
    });

    // Section 4: Debugging Notes
    y += 28;
    ctx.fillStyle = '#D9E8F7';
    ctx.fillRect(48, y, W - 96, 38);
    ctx.fillStyle = '#0D264C';
    ctx.font = 'bold 18px "IBM Plex Mono", monospace';
    ctx.fillText('4. CATATAN DEBUGGING JUJUR (LKPD HLM. 28)', 64, y + 25);
    y += 56;

    const notes = dataset.profile.debugNotes;
    ctx.fillStyle = '#0F172A';
    ctx.font = '16px monospace';
    const blocks = [
      `Data uji yang sempat gagal: ${notes.failedData || '-'}`,
      `Penyebab galat logika: ${notes.bugCause || '-'}`,
      `Langkah perbaikan yang dilakukan: ${notes.fixSteps || '-'}`,
    ];
    blocks.forEach((b) => {
      wrapLines(ctx, b, W - 128).slice(0, 2).forEach((line) => {
        ctx.fillText(line, 64, y);
        y += 26;
      });
      y += 6;
    });

    // Footer Verification Line
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(48, H - 110);
    ctx.lineTo(W - 48, H - 110);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.font = '14px "IBM Plex Mono", monospace';
    ctx.fillText(`Dicetak dari AlgoKantin: Kasir Bebas Bug | ${dataset.timestamp.slice(0, 19).replace('T', ' ')}`, 48, H - 78);
    ctx.fillText('Paraf Guru Pengampu: ________________________', W - 460, H - 78);

    const jpegUrl = canvas.toDataURL('image/jpeg', 0.92);
    const pdfBlob = buildSinglePagePdfFromJpeg(jpegUrl, W, H);
    const filename = `Laporan_AlgoKantin_Kelompok${dataset.groupTag}.pdf`;
    triggerDownload(pdfBlob, filename);
    return filename;
  }

  function csvEscape(val) {
    const str = String(val === null || val === undefined ? '' : val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportCsv(dataset) {
    const headers = Object.keys(dataset.sheetRows[0]);
    const lines = [headers.join(',')];
    dataset.sheetRows.forEach((row) => {
      lines.push(headers.map((h) => csvEscape(row[h])).join(','));
    });
    // UTF-8 BOM guarantees clean Indonesian punctuation in Excel and Google Sheets.
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const filename = `Rekap_AlgoKantin_Kelompok${dataset.groupTag}.csv`;
    triggerDownload(blob, filename);
    return filename;
  }

  function buildTsv(dataset) {
    const headers = Object.keys(dataset.sheetRows[0]);
    const lines = [headers.join('\t')];
    dataset.sheetRows.forEach((row) => {
      lines.push(
        headers
          .map((h) => String(row[h] === null || row[h] === undefined ? '' : row[h]).replace(/[\t\r\n]+/g, ' '))
          .join('\t')
      );
    });
    return lines.join('\n');
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  async function copyTsvForSheets(dataset) {
    const tsv = buildTsv(dataset);
    await copyTextSafe(tsv);
    return dataset.sheetRows.length;
  }

  // Sends structured group report rows to the teacher's Google Apps Script Web App endpoint.
  async function sendToGoogleSheets(dataset, webhookUrl) {
    const url = String(webhookUrl || '').trim();
    if (!url) {
      return {
        ok: false,
        reason: 'missing_url',
        message:
          'URL Google Apps Script belum diatur. Tempel URL di bagian Pengaturan URL Google Sheets di bawah, atau gunakan tombol Unduh Spreadsheet (.csv) / Salin untuk Google Sheets.',
      };
    }

    if (!/^https:\/\/.+/i.test(url)) {
      return {
        ok: false,
        reason: 'invalid_url',
        message: 'URL Web App Google Apps Script harus diawali https:// (misal https://script.google.com/macros/s/.../exec).',
      };
    }

    const payload = {
      source: 'AlgoKantin',
      group: dataset.groupTag,
      track: dataset.track,
      score: dataset.scoreText,
      allClean: dataset.allClean,
      pseudocode: dataset.pseudocode,
      rows: dataset.sheetRows,
    };

    try {
      // text/plain avoids CORS preflight on Google Apps Script Web App endpoints and reads JSON response cleanly.
      const res = await global.fetch(url, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        return {
          ok: false,
          reason: 'http_error',
          message: `Server Google Sheets membalas kode ${res.status}. Mohon coba lagi atau cek koneksi internet.`,
        };
      }
      const data = await res.json().catch(() => null);
      if (data && data.ok === false) {
        return {
          ok: false,
          reason: 'script_error',
          message: `Apps Script melaporkan galat: ${data.error || 'tidak diketahui'}.`,
        };
      }
      return {
        ok: true,
        message: `Rekap Kelompok ${dataset.groupTag} (${dataset.sheetRows.length} baris uji) berhasil tersimpan di Google Sheets Rekap_AlgoKantin!`,
      };
    } catch (_err) {
      return {
        ok: false,
        reason: 'network_error',
        message: 'Tidak dapat menghubungi Google Sheets (periksa koneksi internet). Cadangan file .csv akan diunduh otomatis.',
      };
    }
  }

  AK.ExportReport = {
    buildReportDataset,
    exportPng,
    exportPdf,
    exportCsv,
    copyTsvForSheets,
    copyTextSafe,
    sendToGoogleSheets,
  };
})(window);
