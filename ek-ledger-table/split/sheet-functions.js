function getSheetData(
  sheetName,
  firstRowToConsider,
  firstColToConsider,
  lastColToConsider
) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName); // https://developers.google.com/apps-script/reference/spreadsheet/sheet#getLastRow()

  if (!sheet) {
    Logger.log(`[ERROR] ${sheetName} sheet is not found`);
    return;
  }

  const lastRow = sheet.getLastRow();

  if (lastRow < firstRowToConsider) {
    Logger.log(`[ERROR] ${sheetName} is empty or no data rows to process`);
    return;
  }

  const sheetRange = sheet.getRange(
    firstRowToConsider,
    firstColToConsider,
    lastRow - firstRowToConsider + 1,
    lastColToConsider
  );

  const sheetValues = sheetRange.getValues();

  return { sheetRange, sheetValues };
}

function ordersSheetInfo() {
  return {
    name: "orders",
    firstRowToConsider: 2,
    col: {
      description: 1, // Column A
      price: 2, // Column B
      card: 7, // Column G
      status: 8, // Column H
      statusUpdatedDate: 11, // Column K
    },
  };
}
