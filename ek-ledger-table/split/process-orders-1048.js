function processOrders1048() {
  const config = {
    scriptName: "Process Orders 1048",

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
    `NO UPDATES REQUIRED IN '${sheetName}'`; // TODO conside to move somewhere
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`; // TODO conside to move somewhere
  const emailSubjectOnSuccess = `✅ ${config.scriptName} виконано успішно`; // TODO conside to move somewhere
  const emailSubjectOnError = `❌ ${config.scriptName} не виконано`; // TODO conside to move somewhere

  const ordersInfo = getSheet12345(
    config.ordersSheet.name,
    config.ordersSheet.firstRowToConsider
  );
  const balanceInfo = getSheet12345(
    config.balanceSheet.name,
    config.balanceSheet.firstRowToConsider
  );

  if (!ordersInfo || !balanceInfo) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  const {
    sheet: ordersSheet,
    firstRowToConsider: ordersSheetFirstRowToConsider,
    lastRow: ordersSheetLastRow,
  } = ordersInfo;
  const {
    sheet: balanceSheet,
    firstRowToConsider: balanceSheetFirstRowToConsider,
    lastRow: balanceSheetLastRow,
  } = balanceInfo;

  const ordersSheetColIndex = getSheetColIndexes(config.ordersSheet.col);
  const balanceSheetColIndex = getSheetColIndexes(config.balanceSheet.col);
  Logger.log(ordersSheetColIndex);
  Logger.log(balanceSheetColIndex);
}
