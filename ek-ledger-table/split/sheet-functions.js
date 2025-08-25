function getSheet12345(sheetName, firstRowToConsider) {
  try {
    const sheet =
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

    if (!sheet) {
      Logger.log(`${sheetName} sheet is not found [ERROR]`);
      return;
    }

    const lastRow = sheet.getLastRow();

    if (lastRow < firstRowToConsider) {
      Logger.log(`${sheetName} is empty or no data rows to process [WARNING]`);
      return;
    }

    return { sheet, firstRowToConsider, lastRow };
  } catch (error) {
    Logger.log(`${error}, getSheet() function [ERROR]`);
    return;
  }
}
