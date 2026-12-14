function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";

  if (action !== "allocatePid") {
    return ContentService
      .createTextOutput("OK")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  const callback = e.parameter.callback || "";
  if (!/^__shoptaskPidCallback_[0-9]+_[0-9]+$/.test(callback)) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: "Invalid callback." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }

    let highestAssigned = 0;
    const lastRow = sheet.getLastRow();
    const lastColumn = sheet.getLastColumn();
    if (lastRow >= 2 && lastColumn >= 1) {
      const headers = sheet
        .getRange(1, 1, 1, lastColumn)
        .getValues()[0]
        .map(value => String(value).trim());
      const pidColumn = headers.indexOf("pid") + 1;

      if (pidColumn > 0) {
        const participantIds = sheet
          .getRange(2, pidColumn, lastRow - 1, 1)
          .getValues();

        participantIds.forEach(([value]) => {
          const match = String(value).match(/^P([0-9]+)$/);
          if (match) {
            highestAssigned = Math.max(highestAssigned, Number(match[1]));
          }
        });
      }
    }

    const properties = PropertiesService.getScriptProperties();
    const storedNext = Number(properties.getProperty("nextParticipantNumber"));
    const nextNumber = Math.max(
      Number.isSafeInteger(storedNext) && storedNext > 0 ? storedNext : 1,
      highestAssigned + 1
    );
    if (!Number.isSafeInteger(nextNumber) || nextNumber >= Number.MAX_SAFE_INTEGER) {
      throw new Error("The participant ID sequence is out of range.");
    }

    properties.setProperty("nextParticipantNumber", String(nextNumber + 1));

    const response = JSON.stringify({
      ok: true,
      pid: `P${String(nextNumber).padStart(3, "0")}`
    });
    return ContentService
      .createTextOutput(`${callback}(${response});`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } catch (error) {
    console.error(error);
    return ContentService
      .createTextOutput(`${callback}({"ok":false,"error":"Could not allocate an ID."});`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}
