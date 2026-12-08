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
    const trackMissions =
      typeof AK.getMissionsForTrack === 'function'
        ? AK.getMissionsForTrack(track)
        : Array.isArray(AK.MISSION_CASES)
          ? AK.MISSION_CASES
          : [];
    const totalMissions = trackMissions.length || 5;
    const doneSet = new Set(completedMissions);
    const doneMissionsCount = trackMissions.filter((m) => doneSet.has(m.id)).length;
    const missionSummary = `${doneMissionsCount}/${totalMissions} Kasus`;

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
      connectorMode: (ctxState.logic && ctxState.logic.connectorMode) || 'else_if',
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

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fillStyle) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, strokeStyle, lineWidth = 2) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  function formatIndonesianDate(isoDate) {
    const raw = String(isoDate || '').trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (!m) return raw || '-';
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    const monthIdx = Number(m[2]) - 1;
    const monthName = months[monthIdx] || m[2];
    return `${m[3]} ${monthName} ${m[1]}`;
  }

  function formatLocalTimestamp(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function drawPixelCashierEmblem(ctx, x, y, size) {
    fillRoundRect(ctx, x, y, size, size, 12, '#143570');
    strokeRoundRect(ctx, x, y, size, size, 12, '#7DD3FC', 2.5);

    const p = size / 24;
    const px = (gx, gy, gw, gh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x + gx * p, y + gy * p, gw * p, gh * p);
    };
    // Thermal receipt slip on top
    px(13, 3, 6, 5, '#F8FAFC');
    px(14, 4, 4, 1, '#94A3B8');
    px(14, 6, 3, 1, '#15803D');
    // Monitor & register frame
    px(4, 7, 16, 8, '#0B1220');
    px(5, 8, 14, 6, '#1A61D5');
    px(6, 9, 8, 4, '#7DD3FC');
    px(7, 10, 4, 1.5, '#E0F2FE');
    px(15, 9, 3, 4, '#FACC15');
    // Cash drawer base
    px(3, 15, 18, 6, '#0B1220');
    px(4, 16, 16, 4, '#FACC15');
    px(9, 17, 6, 2, '#92400E');
  }

  function drawHighlightedPseudoLine(ctx, lineText, x, y, baseFont, boldFont, italicFont) {
    const tokenRe =
      /(\/\/.*$|"[^"]*"|\b(?:MULAI|SELESAI)\b|\b(?:INPUT|TAMPILKAN)\b|\b(?:SELAIN ITU JIKA|SELAIN ITU|AKHIR JIKA|JIKA|MAKA)\b|\b(?:subtotal|diskon|totalBayar|uangBayar|kembalian|kurang|statusBayar)\b|\b\d+(?:\.\d+)?\b|>=|<=|>|<|=)/g;

    let cursorX = x;
    let lastIdx = 0;
    let match = tokenRe.exec(lineText);

    while (match !== null) {
      if (match.index > lastIdx) {
        const plainChunk = lineText.slice(lastIdx, match.index);
        ctx.font = baseFont;
        ctx.fillStyle = '#0F172A';
        ctx.fillText(plainChunk, cursorX, y);
        cursorX += ctx.measureText(plainChunk).width;
      }

      const tok = match[0];
      let tokFont = baseFont;
      let tokColor = '#0F172A';

      if (tok.startsWith('//')) {
        tokFont = italicFont;
        tokColor = '#475569';
      } else if (tok === 'MULAI' || tok === 'SELESAI') {
        tokFont = boldFont;
        tokColor = '#9D174D';
      } else if (tok === 'INPUT' || tok === 'TAMPILKAN') {
        tokFont = boldFont;
        tokColor = '#166534';
      } else if (
        tok === 'JIKA' ||
        tok === 'MAKA' ||
        tok === 'SELAIN ITU JIKA' ||
        tok === 'SELAIN ITU' ||
        tok === 'AKHIR JIKA'
      ) {
        tokFont = boldFont;
        tokColor = '#92400E';
      } else if (
        tok === 'subtotal' ||
        tok === 'diskon' ||
        tok === 'totalBayar' ||
        tok === 'uangBayar' ||
        tok === 'kembalian' ||
        tok === 'kurang' ||
        tok === 'statusBayar'
      ) {
        tokFont = boldFont;
        tokColor = '#1D4ED8';
      }

      ctx.font = tokFont;
      ctx.fillStyle = tokColor;
      ctx.fillText(tok, cursorX, y);
      cursorX += ctx.measureText(tok).width;

      lastIdx = match.index + tok.length;
      match = tokenRe.exec(lineText);
    }

    if (lastIdx < lineText.length) {
      const tail = lineText.slice(lastIdx);
      ctx.font = baseFont;
      ctx.fillStyle = '#0F172A';
      ctx.fillText(tail, cursorX, y);
    }
    ctx.font = baseFont;
  }

  function pdfEscapeAscii(str) {
    return String(str || '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  // Wraps an A4 canvas JPEG inside a standards-compliant PDF 1.4 binary with zero CDN dependencies.
  function buildSinglePagePdfFromJpeg(jpegDataUrl, imgWidth, imgHeight, pdfTitle) {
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

    // 6: Document Info metadata
    startObj(6);
    pushStr(
      `<< /Title (${pdfEscapeAscii(pdfTitle || 'Laporan Simulasi AlgoKantin')}) ` +
        `/Creator (AlgoKantin: Kasir Bebas Bug) >>\nendobj\n`
    );

    const xrefPos = cursor;
    pushStr('xref\n0 7\n0000000000 65535 f \n');
    for (let id = 1; id <= 6; id += 1) {
      pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  // Renders crisp 200 DPI A4 portrait report (1654x2339) into an offscreen canvas.
  function renderPdfCanvas(dataset) {
    const fmt = AK.formatRp;
    const W = 1654;
    const H = 2339;
    const M = 64;
    const CW = W - M * 2;
    const SANS = '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
    const MONO = '"IBM Plex Mono", Consolas, "Courier New", monospace';

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Header Masthead (y: 54 -> 202)
    fillRoundRect(ctx, M, 54, CW, 148, 16, '#0D264C');
    fillRoundRect(ctx, M, 188, CW, 14, 0, '#1A61D5');
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(M + 16, 54, CW - 32, 4);

    drawPixelCashierEmblem(ctx, M + 22, 78, 88);

    ctx.fillStyle = '#7DD3FC';
    ctx.font = `bold 17px ${MONO}`;
    ctx.fillText('SMK NEGERI 2 SURAKARTA  |  DASAR-DASAR PPLG (KELAS X / FASE E)', M + 132, 95);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 34px ${SANS}`;
    ctx.fillText('LAPORAN PRAKTIK SIMULASI ALGOKANTIN', M + 132, 136);

    ctx.fillStyle = '#D9E8F7';
    ctx.font = `18px ${SANS}`;
    ctx.fillText(
      'Pengujian Black-Box Algoritma Sekuensial & Percabangan Logika Kasir',
      M + 132,
      168
    );

    const stampW = 286;
    const stampH = 92;
    const stampX = W - M - stampW - 22;
    const stampY = 76;
    fillRoundRect(ctx, stampX, stampY, stampW, stampH, 12, dataset.allClean ? '#15803D' : '#B45309');
    strokeRoundRect(ctx, stampX, stampY, stampW, stampH, 12, '#F8FAFC', 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `bold 24px ${SANS}`;
    ctx.fillText(dataset.allClean ? 'LULUS 100%' : `SKOR ${dataset.scoreText}`, stampX + stampW / 2, stampY + 42);
    ctx.font = `bold 15px ${MONO}`;
    ctx.fillText(
      dataset.allClean ? 'KASIR BEBAS BUG' : 'PERLU PERBAIKAN',
      stampX + stampW / 2,
      stampY + 70
    );
    ctx.textAlign = 'left';

    // Identity & Summary Cards Row (y: 222 -> 394)
    const rowY = 222;
    const rowH = 172;
    const idW = 936;
    const sumX = M + idW + 20;
    const sumW = CW - idW - 20;

    fillRoundRect(ctx, M, rowY, idW, rowH, 12, '#F8FAFC');
    strokeRoundRect(ctx, M, rowY, idW, rowH, 12, '#CBD5E1', 2);

    ctx.fillStyle = '#1E3A8A';
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText('IDENTITAS KELOMPOK', M + 22, rowY + 30);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M + 22, rowY + 42);
    ctx.lineTo(M + idW - 22, rowY + 42);
    ctx.stroke();

    const drawIdField = (fx, fy, label, value) => {
      ctx.fillStyle = '#475569';
      ctx.font = `bold 15px ${SANS}`;
      ctx.fillText(label, fx, fy);
      ctx.fillStyle = '#0F172A';
      ctx.font = `bold 18px ${SANS}`;
      ctx.fillText(value, fx + 148, fy);
    };

    drawIdField(M + 22, rowY + 72, 'Kelompok', `: Kelompok ${dataset.groupTag}`);
    drawIdField(M + 470, rowY + 72, 'Kelas', `: ${dataset.profile.className || 'X PPLG'}`);
    drawIdField(M + 22, rowY + 104, 'Tanggal Uji', `: ${formatIndonesianDate(dataset.profile.date)}`);
    drawIdField(M + 470, rowY + 104, 'Jalur Aktif', `: Jalur ${dataset.track}`);

    ctx.fillStyle = '#475569';
    ctx.font = `bold 15px ${SANS}`;
    ctx.fillText('Anggota', M + 22, rowY + 136);
    ctx.fillStyle = '#0F172A';
    ctx.font = `17px ${SANS}`;
    const memberWrapped = wrapLines(ctx, `: ${formatMembersSummary(dataset.profile)}`, idW - 188);
    memberWrapped.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, M + 170, rowY + 136 + idx * 22);
    });

    // Right Summary Card
    fillRoundRect(ctx, sumX, rowY, sumW, rowH, 12, '#EFF6FF');
    strokeRoundRect(ctx, sumX, rowY, sumW, rowH, 12, '#93C5FD', 2);

    ctx.fillStyle = '#1E3A8A';
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText('RINGKASAN CAPAIAN', sumX + 22, rowY + 30);

    ctx.fillStyle = '#475569';
    ctx.font = `15px ${SANS}`;
    ctx.fillText('Skor Uji Batas', sumX + 22, rowY + 62);
    ctx.fillText('Misi Modul Ajar', sumX + 286, rowY + 62);

    ctx.fillStyle = '#1E3A8A';
    ctx.font = `bold 32px ${MONO}`;
    ctx.fillText(dataset.scoreText, sumX + 22, rowY + 102);
    ctx.fillText(dataset.missionSummary, sumX + 286, rowY + 102);

    const missions =
      typeof AK.getMissionsForTrack === 'function'
        ? AK.getMissionsForTrack(dataset.track)
        : Array.isArray(AK.MISSION_CASES)
          ? AK.MISSION_CASES
          : [];
    const doneSet = new Set(Array.isArray(dataset.completedMissions) ? dataset.completedMissions : []);
    const pillStartX = sumX + 22;
    const pillY = rowY + 122;
    const pillGap = 8;
    const pillCount = Math.max(1, missions.length);
    const pillW = Math.floor((sumW - 44 - pillGap * (pillCount - 1)) / pillCount);

    for (let i = 0; i < missions.length; i += 1) {
      const mItem = missions[i];
      const mDone = mItem ? doneSet.has(mItem.id) : false;
      const px = pillStartX + i * (pillW + pillGap);
      fillRoundRect(ctx, px, pillY, pillW, 32, 7, mDone ? '#15803D' : '#E2E8F0');
      ctx.fillStyle = mDone ? '#FFFFFF' : '#475569';
      ctx.textAlign = 'center';
      ctx.font = `bold 14px ${MONO}`;
      ctx.fillText(mDone ? `K${i + 1} OK` : `K${i + 1}`, px + pillW / 2, pillY + 21);
    }
    ctx.textAlign = 'left';

    function drawSectionHeader(numStr, titleStr, metaStr, secY) {
      fillRoundRect(ctx, M, secY, 34, 34, 8, '#1A61D5');
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `bold 18px ${MONO}`;
      ctx.fillText(numStr, M + 17, secY + 23);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#0D264C';
      ctx.font = `bold 20px ${SANS}`;
      ctx.fillText(titleStr, M + 48, secY + 24);

      if (metaStr) {
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'right';
        ctx.font = `15px ${MONO}`;
        ctx.fillText(metaStr, M + CW, secY + 23);
        ctx.textAlign = 'left';
      }

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(M, secY + 40);
      ctx.lineTo(M + CW, secY + 40);
      ctx.stroke();
    }

    // Section 1: Pseudocode (y = 414)
    let y = 414;
    const pLines = dataset.pseudocode.split('\n');
    const modeLabel = dataset.connectorMode === 'separate_if' ? 'JIKA TERPISAH' : 'SELAIN ITU JIKA';
    drawSectionHeader(
      '1',
      'PSEUDOCODE HASIL RAKITAN KELOMPOK',
      `${pLines.length} baris | Mode: ${modeLabel}`,
      y
    );
    y += 50;

    const lineH = pLines.length > 16 ? 22 : 26;
    const pBoxH = pLines.length * lineH + 28;
    const gutterW = 60;

    fillRoundRect(ctx, M, y, CW, pBoxH, 10, '#F8FAFC');
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(M + 2, y + 2, gutterW, pBoxH - 4);
    strokeRoundRect(ctx, M, y, CW, pBoxH, 10, '#CBD5E1', 2);

    const codeBaseFont = `17px ${MONO}`;
    const codeBoldFont = `bold 17px ${MONO}`;
    const codeItalicFont = `italic 16.5px ${MONO}`;

    pLines.forEach((line, idx) => {
      const ly = y + 28 + idx * lineH;
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'right';
      ctx.font = `15px ${MONO}`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), M + gutterW - 12, ly);
      ctx.textAlign = 'left';

      drawHighlightedPseudoLine(
        ctx,
        line,
        M + gutterW + 18,
        ly,
        codeBaseFont,
        codeBoldFont,
        codeItalicFont
      );
    });
    y += pBoxH + 22;

    // Section 2: Black-Box Trace Table
    drawSectionHeader(
      '2',
      `HASIL PENGUJIAN BLACK-BOX (${dataset.totalCases} NILAI BATAS)`,
      `Jalur ${dataset.track}`,
      y
    );
    y += 50;

    const tblX = M;
    const tblW = CW;
    const colWidths = [68, 372, 444, 482, 160];
    const colStarts = [
      tblX,
      tblX + colWidths[0],
      tblX + colWidths[0] + colWidths[1],
      tblX + colWidths[0] + colWidths[1] + colWidths[2],
      tblX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
    ];
    const hdrH = 44;
    const rh = dataset.rows.length > 6 ? 56 : 66;
    const sumBarH = 38;
    const tblTotalH = hdrH + dataset.rows.length * rh + sumBarH;

    fillRoundRect(ctx, tblX, y, tblW, hdrH, 10, '#0D264C');
    ctx.fillStyle = '#0D264C';
    ctx.fillRect(tblX, y + hdrH - 12, tblW, 12);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 16px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('No', colStarts[0] + colWidths[0] / 2, y + 28);
    ctx.textAlign = 'left';
    ctx.fillText('Input & Skenario Uji', colStarts[1] + 16, y + 28);
    ctx.fillText('Aturan Resmi Kantin', colStarts[2] + 16, y + 28);
    ctx.fillText('Hasil Mesin Kasir', colStarts[3] + 16, y + 28);
    ctx.textAlign = 'center';
    ctx.fillText('Status', colStarts[4] + colWidths[4] / 2, y + 28);
    ctx.textAlign = 'left';

    let rowY = y + hdrH;
    dataset.rows.forEach((row, idx) => {
      const isBugRow = row.status === 'BUG';
      const rowBg = isBugRow ? '#FFFBEB' : idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillStyle = rowBg;
      ctx.fillRect(tblX, rowY, tblW, rh);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tblX, rowY + rh);
      ctx.lineTo(tblX + tblW, rowY + rh);
      ctx.stroke();

      const topBaseline = rowY + (rh > 60 ? 27 : 23);
      const subBaseline = rowY + (rh > 60 ? 49 : 43);

      // Col 0: No
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      ctx.font = `bold 17px ${MONO}`;
      ctx.fillText(String(row.no), colStarts[0] + colWidths[0] / 2, topBaseline + 8);
      ctx.textAlign = 'left';

      // Col 1: Input & Scenario
      const inMain = row.kind === 'payment' ? `Bayar ${fmt(row.uangBayar)}` : fmt(row.subtotal);
      const inSub = row.kind === 'payment' ? 'Tagihan Rp40.000 (Jalur C)' : row.reason;
      ctx.fillStyle = '#0F172A';
      ctx.font = `bold 17px ${MONO}`;
      ctx.fillText(inMain, colStarts[1] + 16, topBaseline);
      ctx.fillStyle = '#475569';
      ctx.font = `14.5px ${SANS}`;
      ctx.fillText(inSub, colStarts[1] + 16, subBaseline);

      // Col 2: Official rule
      const expMain =
        row.kind === 'payment'
          ? row.officialPayment
          : `Diskon ${fmt(row.officialDiskon)}`;
      const expSub =
        row.kind === 'payment'
          ? `Evaluasi: ${row.uangBayar >= row.officialTotal ? 'True (Cukup)' : 'False (Kurang)'}`
          : `Total: ${fmt(row.officialTotal)}`;
      ctx.fillStyle = '#0F172A';
      ctx.font = `bold 16.5px ${MONO}`;
      ctx.fillText(expMain, colStarts[2] + 16, topBaseline);
      ctx.fillStyle = '#475569';
      ctx.font = `15px ${MONO}`;
      ctx.fillText(expSub, colStarts[2] + 16, subBaseline);

      // Col 3: Actual simulation
      let actMain = 'Belum diuji';
      let actSub = 'Jalankan uji nilai batas';
      if (row.status !== 'BELUM') {
        if (row.kind === 'payment') {
          const parts = String(row.simSummary || '').split('|');
          actMain = (parts[1] || row.simSummary || '-').trim();
          actSub = `Evaluasi: ${(parts[0] || '-').trim()}`;
        } else {
          actMain = `Diskon ${fmt(row.simDiskon)}`;
          actSub = `Total: ${fmt(row.simTotal)}`;
        }
      }
      ctx.fillStyle = isBugRow ? '#B45309' : row.status === 'OK' ? '#15803D' : '#475569';
      ctx.font = `bold 16.5px ${MONO}`;
      ctx.fillText(actMain, colStarts[3] + 16, topBaseline);
      ctx.fillStyle = isBugRow ? '#B45309' : '#475569';
      ctx.font = `15px ${MONO}`;
      ctx.fillText(actSub, colStarts[3] + 16, subBaseline);

      // Col 4: Status Pill
      const badgeBg =
        row.status === 'OK' ? '#15803D' : row.status === 'BUG' ? '#B45309' : '#475569';
      const badgeW = 98;
      const badgeH = 30;
      const badgeX = colStarts[4] + (colWidths[4] - badgeW) / 2;
      const badgeY = rowY + (rh - badgeH) / 2;
      fillRoundRect(ctx, badgeX, badgeY, badgeW, badgeH, 8, badgeBg);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `bold 15px ${MONO}`;
      ctx.fillText(row.status, badgeX + badgeW / 2, badgeY + 20);
      ctx.textAlign = 'left';

      rowY += rh;
    });

    // Summary Bar below table
    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(tblX, rowY, tblW, sumBarH);
    const pct = dataset.totalCases > 0 ? Math.round((dataset.okCount / dataset.totalCases) * 100) : 0;
    ctx.fillStyle = '#1E3A8A';
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText(
      `Ringkasan Uji: ${dataset.okCount} dari ${dataset.totalCases} uji nilai batas cocok aturan resmi (${pct}%).`,
      tblX + 18,
      rowY + 25
    );

    strokeRoundRect(ctx, tblX, y, tblW, tblTotalH, 10, '#94A3B8', 2);
    y += tblTotalH + 22;

    // Section 3: Catatan Debugging Jujur
    drawSectionHeader(
      '3',
      'CATATAN DEBUGGING JUJUR (BLAMELESS DEBUGGING, LKPD HLM. 28)',
      '',
      y
    );
    y += 50;

    const notes = dataset.profile.debugNotes;
    const footerTopY = 2114;
    const availH = Math.max(250, footerTopY - 24 - y);
    const cardGap = 12;
    const cardH = Math.min(122, Math.max(82, Math.floor((availH - cardGap * 2) / 3)));

    const debugCards = [
      {
        title: 'Data Uji yang Sempat Gagal',
        text: notes.failedData || '(Belum diisi kelompok)',
        accent: '#1A61D5',
      },
      {
        title: 'Penyebab Galat Logika',
        text: notes.bugCause || '(Belum diisi kelompok)',
        accent: '#B45309',
      },
      {
        title: 'Langkah Perbaikan yang Dilakukan',
        text: notes.fixSteps || '(Belum diisi kelompok)',
        accent: '#15803D',
      },
    ];

    debugCards.forEach((card, idx) => {
      const cy = y + idx * (cardH + cardGap);
      fillRoundRect(ctx, M, cy, CW, cardH, 10, '#F8FAFC');
      strokeRoundRect(ctx, M, cy, CW, cardH, 10, '#CBD5E1', 2);
      fillRoundRect(ctx, M + 2, cy + 2, 8, cardH - 4, 4, card.accent);

      ctx.fillStyle = '#1E3A8A';
      ctx.font = `bold 16px ${SANS}`;
      ctx.fillText(card.title, M + 24, cy + 28);

      ctx.fillStyle = '#0F172A';
      ctx.font = `17px ${SANS}`;
      const maxNoteLines = cardH >= 106 ? 3 : 2;
      wrapLines(ctx, card.text, CW - 48)
        .slice(0, maxNoteLines)
        .forEach((wl, lineIdx) => {
          ctx.fillText(wl, M + 24, cy + 56 + lineIdx * 24);
        });
    });

    // Footer & Teacher Verification Block (y = 2114 -> 2284)
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, footerTopY);
    ctx.lineTo(W - M, footerTopY);
    ctx.stroke();

    const localTimeStr = formatLocalTimestamp(new Date());
    ctx.fillStyle = '#0F172A';
    ctx.font = `bold 16px ${SANS}`;
    ctx.fillText('Dokumen portofolio otomatis dari AlgoKantin: Kasir Bebas Bug', M, footerTopY + 34);

    ctx.fillStyle = '#475569';
    ctx.font = `15px ${MONO}`;
    ctx.fillText(
      `Waktu Cetak: ${localTimeStr}  |  Skor Uji: ${dataset.scoreText}  |  Progres Misi: ${dataset.missionSummary}`,
      M,
      footerTopY + 66
    );
    ctx.font = `15px ${SANS}`;
    ctx.fillText(
      'Aturan Resmi Kantin: >= Rp50.000 (Diskon 20%)  |  >= Rp25.000 (Diskon 10%)  |  < Rp25.000 (0%)',
      M,
      footerTopY + 98
    );

    const verifW = 410;
    const verifH = 142;
    const verifX = W - M - verifW;
    const verifY = footerTopY + 18;
    fillRoundRect(ctx, verifX, verifY, verifW, verifH, 10, '#FFFFFF');
    fillRoundRect(ctx, verifX, verifY, verifW, 34, 10, '#F1F5F9');
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(verifX, verifY + 22, verifW, 12);
    strokeRoundRect(ctx, verifX, verifY, verifW, verifH, 10, '#94A3B8', 2);

    ctx.fillStyle = '#0D264C';
    ctx.font = `bold 15px ${SANS}`;
    ctx.fillText('VERIFIKASI GURU PENGAMPU', verifX + 18, verifY + 23);

    ctx.fillStyle = '#0F172A';
    ctx.font = `16px ${SANS}`;
    ctx.fillText('Nilai   :  _________ / 100', verifX + 18, verifY + 72);
    ctx.fillText('Paraf  :  ________________________', verifX + 18, verifY + 114);

    return canvas;
  }

  // Renders clean print-ready A4 portrait report (1654x2339) and downloads genuine PDF.
  function exportPdf(dataset) {
    const canvas = renderPdfCanvas(dataset);
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.96);
    const pdfBlob = buildSinglePagePdfFromJpeg(
      jpegUrl,
      canvas.width,
      canvas.height,
      `Laporan AlgoKantin Kelompok ${dataset.groupTag}`
    );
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
    renderPdfCanvas,
    exportPng,
    exportPdf,
    exportCsv,
    copyTsvForSheets,
    copyTextSafe,
    sendToGoogleSheets,
  };
})(window);
