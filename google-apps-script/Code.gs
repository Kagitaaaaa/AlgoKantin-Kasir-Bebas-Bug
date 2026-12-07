/**
 * Google Apps Script Web App untuk Rekap Otomatis AlgoKantin: Kasir Bebas Bug.
 *
 * Cara pasang:
 * 1. Buka Google Sheets baru untuk rekap kelas PPLG.
 * 2. Klik menu Extensions > Apps Script.
 * 3. Hapus kode bawaan, tempel seluruh isi file ini, lalu klik Save.
 * 4. Klik Deploy > New deployment > pilih jenis Web app.
 * 5. Execute as: Me | Who has access: Anyone > klik Deploy.
 * 6. Salin Web app URL (berakhiran /exec) lalu tempel di tombol Sheets & PDF > Pengaturan URL Google Sheets.
 */

var SHEET_NAME = 'Rekap_AlgoKantin';
var HEADERS = [
  'Timestamp',
  'Kelompok',
  'Nama_Anggota',
  'Jalur',
  'No_Uji',
  'Input_Subtotal',
  'Input_UangBayar',
  'Diskon_Resmi',
  'Total_Resmi',
  'Hasil_Simulasi',
  'Status_OK_BUG',
  'Total_Skor',
  'Catatan_Debugging',
];

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: 'AlgoKantin Rekap Web App',
      sheet: SHEET_NAME,
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var rows = Array.isArray(data.rows) ? data.rows : [];
    var sheet = getOrCreateSheet_();

    if (rows.length > 0) {
      var matrix = rows.map(function (r) {
        return HEADERS.map(function (key) {
          return r[key] !== undefined && r[key] !== null ? r[key] : '';
        });
      });
      var startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, matrix.length, HEADERS.length).setValues(matrix);
    }

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        inserted: rows.length,
        sheet: SHEET_NAME,
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({
        ok: false,
        error: String(err),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
