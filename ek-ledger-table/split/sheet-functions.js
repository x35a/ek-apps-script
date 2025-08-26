function getSheet12345(sheetName) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

  if (!sheet) {
    Logger.log(`${sheetName} sheet is not found [ERROR]`);
    return;
  }

  return sheet;
}

function getSheetLastRow(sheet, firstRowToConsider) {
  const lastRow = sheet.getLastRow(); // TODO add try catch

  if (lastRow < firstRowToConsider) {
    Logger.log(`${sheetName} is empty or no data rows to process [ERROR]`);
    return;
  }

  return lastRow;
}
