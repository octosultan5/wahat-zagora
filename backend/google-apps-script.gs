// =========================================================================
// PÉPINIÈRE OASIS ZAGORA (OMAR - 0635676716)
// Google Sheets Backend Web App (100% Free, Zero Server Maintenance)
// 1. Create a Google Sheet -> Extensions -> Apps Script -> Paste this code
// 2. Deploy -> New Deployment -> Web App -> Execute as: Me -> Access: Anyone
// 3. Copy the Web App URL and paste it inside admin.html -> Settings!
// =========================================================================

const SHEET_NAME = 'Leads';
// Optional: Paste CallMeBot API Key here to send instant WhatsApp notifications to Omar (0635676716)
const OMAR_WHATSAPP_PHONE = '212635676716';
const CALLMEBOT_API_KEY = '';

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'ID', 'Date', 'Nom', 'Téléphone', 'Ville',
      'Service', 'Surface / Quantité', 'Langue', 'Statut', 'Devis (MAD)', 'Notes'
    ]);
    sheet.getRange(1, 1, 1, 11).setFontWeight('bold').setBackground('#0A2E20').setFontColor('#FFFFFF');
  }
  return sheet;
}

function doGet(e) {
  const sheet = getOrCreateSheet();
  const rows = sheet.getDataRange().getValues();
  const leads = [];
  for (let i = rows.length - 1; i >= 1; i--) {
    const r = rows[i];
    leads.push({
      id: r[0], created_at: r[1], name: r[2], phone: r[3], city: r[4],
      service: r[5], size: r[6], lang: r[7], status: r[8], estimate_mad: Number(r[9] || 0), notes: r[10] || ''
    });
  }
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, leads: leads }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const sheet = getOrCreateSheet();
  const data = JSON.parse(e.postData.contents || '{}');

  if (data.action === 'update' && data.id) {
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === data.id) {
        if (data.status !== undefined) sheet.getRange(i + 1, 9).setValue(data.status);
        if (data.estimate_mad !== undefined) sheet.getRange(i + 1, 10).setValue(data.estimate_mad);
        if (data.notes !== undefined) sheet.getRange(i + 1, 11).setValue(data.notes);
        break;
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }

  sheet.appendRow([
    data.id || ('WZ-' + Date.now()),
    data.created_at || new Date().toISOString(),
    data.name || '',
    data.phone || '',
    data.city || '',
    data.service || '',
    data.size || '',
    data.lang || 'ar',
    data.status || 'Nouveau',
    data.estimate_mad || 0,
    data.notes || ''
  ]);

  // Instant WhatsApp notification to Omar via CallMeBot (100% free)
  if (CALLMEBOT_API_KEY) {
    try {
      var waMsg = '🌿 Nouveau Lead Oasis Zagora!\n'
        + '👤 Nom: ' + (data.name || '') + '\n'
        + '📞 Tél: ' + (data.phone || '') + '\n'
        + '📍 Ville: ' + (data.city || '') + '\n'
        + '🌱 Demande: ' + (data.service || '') + '\n'
        + '📝 Détails: ' + (data.size || '');
      var waUrl = 'https://api.callmebot.com/whatsapp.php?phone=' + OMAR_WHATSAPP_PHONE
        + '&text=' + encodeURIComponent(waMsg)
        + '&apikey=' + encodeURIComponent(CALLMEBOT_API_KEY);
      UrlFetchApp.fetch(waUrl, { muteHttpExceptions: true });
    } catch (err) {
      Logger.log('WhatsApp notify error: ' + err);
    }
  }

  // Optional: Instant email alert to the owner when a new lead arrives
  // Uncomment and put Omar's Gmail below if desired:
  // MailApp.sendEmail('omar@gmail.com', 'Nouveau Lead Oasis Zagora: ' + (data.name || ''), 'Tel: ' + (data.phone || '') + '\nVille: ' + (data.city || '') + '\nDemande: ' + (data.service || '') + '\nDetails: ' + (data.size || ''));

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
