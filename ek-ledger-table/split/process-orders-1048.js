function processOrders1048() {
  const config = {
    scriptName: "Process 1048 Orders",

    ordersSheet: {
      name: "orderstest",
      firstRowToConsider: 2,
      col: {
        description: 1, // Column A
        price: 2, // Column B
        card: 7, // Column G
        status: 8, // Column H
        statusUpdatedDate: 11, // Column K
      },
    },
    balanceSheet: {
      name: "balancetest",
      firstRowToConsider: 2,
      col: {
        total: 1, // Column A
        date: 2, // Column B
        description: 3, // Column C
      },
    },
  };

  const noSheetUpdatesMessage = (sheetName) =>
    `NO UPDATES REQUIRED IN '${sheetName}'`;
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`;
  const emailSubjectOnSuccess = `✅ ${config.scriptName} виконано успішно`;
  const emailSubjectOnError = `❌ Помилка у скрипті ${config.scriptName}`;

  const {
    sheet: ordersSheet,
    firstRowToConsider: ordersSheetFirstRowToConsider,
    lastRow: ordersSheetLastRow,
  } = getSheet(config.ordersSheet.name, config.ordersSheet.firstRowToConsider);
  const {
    sheet: balanceSheet,
    firstRowToConsider: balanceSheetFirstRowToConsider,
    lastRow: balanceSheetLastRow,
  } = getSheet(
    config.balanceSheet.name,
    config.balanceSheet.firstRowToConsider
  );

  if (!ordersSheet || !balanceSheet) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  function getSheet(sheetName, firstRowToConsider) {
    try {
      const sheet =
        SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

      if (!sheet) {
        Logger.log(
          `[SHEET_IS_NOT_FOUND] Sheet with name "${sheetName}" not found.`
        );
        return;
      }

      const lastRow = sheet.getLastRow();

      if (lastRow < firstRowToConsider) {
        Logger.log(
          `[SHEET_IS_EMPTY] Sheet: ${sheetName} No data rows to process.`
        );
        return;
      }

      return { sheet, firstRowToConsider, lastRow };
    } catch (error) {
      Logger.log(`Error: in getSheet() function ${error}`);
      return;
    }
  }
}
