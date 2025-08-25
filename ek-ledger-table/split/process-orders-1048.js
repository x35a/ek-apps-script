function processOrders1048() {
  const config = {
    scriptName: "Process Orders 1048",

    ordersSheet: {
      name: "orderstest",
      firstRowToConsider: {
        number: 2,
        index: 1,
      },
      col: {
        description: {
          number: 1, // Column A
          index: 0,
        },
        price: {
          number: 2, // Column B
          index: 1,
        },
        card: {
          number: 7, // Column G
          index: 6,
        },
        status: {
          number: 8, // Column H
          index: 7,
        },
        statusUpdatedDate: {
          number: 11, // Column K
          index: 10,
        },
      },
    },
  };

  const noSheetUpdatesMessage = (sheetName) =>
    `NO UPDATES REQUIRED IN '${sheetName}'`; // TODO conside to move somewhere
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`; // TODO conside to move somewhere
  const emailSubjectOnSuccess = `✅ ${config.scriptName} виконано успішно`; // TODO conside to move somewhere
  const emailSubjectOnError = `❌ ${config.scriptName} не виконано`; // TODO conside to move somewhere

  const ordersSheetClass = getSheet12345(config.ordersSheet.name); // https://developers.google.com/apps-script/reference/spreadsheet/sheet#getLastRow()

  if (!ordersSheetClass) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  const ordersSheetLastRow = getSheetLastRow(ordersSheetClass); // { number: 3, index: 2 }

  if (!ordersSheetLastRow) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  // TODO try catch
  const ordersSheetRange = ordersSheetClass.getRange(
    config.ordersSheet.firstRowToConsider.number,
    config.ordersSheet.col.description.number,
    ordersSheetLastRow.number -
      config.ordersSheet.firstRowToConsider.number +
      1,
    11 // Read 11 columns (A through K)
  );

  // TODO try catch
  const ordersSheetValues = ordersSheetRange.getValues();

  Logger.log(ordersSheetValues);
}
