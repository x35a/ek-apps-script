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
      Logger.log(`${sheetName} is empty or no data rows to process [ERROR]`);
      return;
    }

    return { sheet, firstRowToConsider, lastRow };
  } catch (error) {
    Logger.log(`${error}, getSheet() function [ERROR]`);
    return;
  }
}

function getSheetColIndexes(ordersSheetCol) {
  return Object.fromEntries(
    Object.entries(ordersSheetCol).map(([key, value]) => [
      key,
      typeof value === "number" ? value - 1 : value,
    ])
  );
}

function getSheetRange() {}
function getSheetValues() {}
function getSheetTimeZone() {}

// // Reading up to Column K (11 columns starting from A) includes all needed cols.
// const ordersSheetRangeToRead = ordersSheet.getRange(
//   ordersSheetFirstRowToConsider,
//   ordersSheetDescriptionColIndex + 1, // 1-based start column (A)
//   ordersSheetLastRow - ordersSheetFirstRowToConsider + 1,
//   11 // Read 11 columns (A through K)
// );
// const ordersSheetValues = ordersSheetRangeToRead.getValues();

// const today = new Date(); // Отримуємо об'єкт дати один раз
// // === ДОДАНО: Отримуємо часовий пояс таблиці для форматування дати ===
// const spreadsheetTimeZone =
//   SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
// // ===================================================================
