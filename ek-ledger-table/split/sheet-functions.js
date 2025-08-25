function getSheet12345(sheetName) {
  try {
    const sheet =
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName); // TODO catch this row only

    if (!sheet) {
      Logger.log(`${sheetName} sheet is not found [ERROR]`);
      return;
    }

    return sheet;
  } catch (error) {
    Logger.log(`${error}, getSheet() function [ERROR]`);
    return;
  }
}

function getSheetLastRow(sheet, firstRowToConsider) {
  const lastRow = sheet.getLastRow(); // TODO add try catch

  if (lastRow < firstRowToConsider) {
    Logger.log(`${sheetName} is empty or no data rows to process [ERROR]`);
    return;
  }

  const number = lastRow;
  const index = lastRow - 1;

  return { number: number, index: index };
}
