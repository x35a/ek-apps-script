function getSheet12345(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

  if (!sheet) {
    Logger.log(`[ERROR] ${sheetName} sheet is not found`);
    return;
  }

  return sheet;
}

function getSheetLastRow(sheet, firstRowToConsider) {
  const lastRow = sheet.getLastRow(); // TODO add try catch

  if (lastRow < firstRowToConsider) {
    Logger.log(`[ERROR] ${sheetName} is empty or no data rows to process`);
    return;
  }

  return lastRow;
}
