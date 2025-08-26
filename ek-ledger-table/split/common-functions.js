function getIndex(numeber) {
  return numeber - 1;
}

function noSheetUpdatesMessage(sheetName) {
  return `NO UPDATES REQUIRED IN '${sheetName}'`;
}

function getTodayFormattedString() {
  // Formate Date
  const today = new Date();
  const spreadsheetTimeZone =
    SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const todayFormattedString = Utilities.formatDate(
    today,
    spreadsheetTimeZone,
    "dd/MM/yyyy"
  );
  return todayFormattedString;
}

function getEmailSubjectOnErrorOrWarning(scriptName) {
  return `⚠️ ${scriptName} має WARNING або ERROR`;
}

function getLogsAndSendEmailIfErrors(email, subject) {
  let logMessage = Logger.getLog();

  // Перевіряємо чи є в логах "warning" або "error" (без врахування регістру)
  const hasErrorsOrWarnings = /warning|error/i.test(logMessage);

  if (hasErrorsOrWarnings) {
    logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів
    commonLib.sendEmail(email, subject, logMessage);
  } else {
    Logger.log("No warnings or errors found in logs - email not sent");
  }
}
