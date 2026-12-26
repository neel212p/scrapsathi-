/**
 * Optional Google Apps Script Web App for private Google Sheets lead storage.
 * Deploy as Web App -> Execute as: Me -> Who has access: Anyone.
 * Set LEADS_WEBHOOK_URL and LEADS_WEBHOOK_SECRET in your server environment (.env.local / Vercel).
 * Set Script Property "WEBHOOK_SECRET" to the exact same value.
 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents || "{}");
    var expectedSecret = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET");
    if (!expectedSecret || data.secret !== expectedSecret) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Unauthorized" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Timestamp",
        "Name",
        "Phone",
        "City",
        "Material",
        "Quantity",
        "Consent",
        "Source"
      ]);
    }

    sheet.appendRow([
      String(data.timestamp || new Date().toISOString()),
      sanitizeCell(data.name),
      sanitizeCell(data.phone),
      sanitizeCell(data.city),
      sanitizeCell(data.material),
      sanitizeCell(data.quantity),
      Boolean(data.consent),
      sanitizeCell(data.source || "ScrapSaathi Demo")
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function sanitizeCell(val) {
  var s = String(val || "").trim();
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

