function processOrders3(config) {

  const email = config.email;
  let subject = config.subject(config.scriptName);
  const scriptName = config.scriptName;
  const loopTimeout = config.loopTimeout;

  try {
    const ordersSheetName = config.ordersSheet.name;
    const balanceSheetName = config.balanceSheet.name;

    // TODO what if make a getSheet func includes checks from SpreadsheetApp to isEmptySheet
    // test errors

    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);
    const balanceSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheetName);

    if (!ordersSheet) {
      // onSheetNotFound(ordersSheetName, email, subject);
      Logger.log(config.log.sheetNotFound(ordersSheetName));
      getLogsAndSendEmail(email, subject);
      return;
    }
    if (!balanceSheet) {
      // onSheetNotFound(balanceSheetName, email, subject);
      Logger.log(config.log.sheetNotFound(balanceSheetName));
      getLogsAndSendEmail(email, subject);
      return;
    }

    const ordersSheetFirstRowToConsider = config.firstDataRow; // Skip header row
    const ordersSheetLastRow = ordersSheet.getLastRow()
    if (isEmptySheet(ordersSheetName, ordersSheetFirstRowToConsider, ordersSheetLastRow)) {
      getLogsAndSendEmail(email, subject)
      return;
    }

    const balanceSheetFirstRowToConsider = config.firstDataRow; // Skip header row
    const balanceSheetLastRow = balanceSheet.getLastRow()
    if (isEmptySheet(balanceSheetName, balanceSheetFirstRowToConsider, balanceSheetLastRow)) {
      getLogsAndSendEmail(email, subject)
      return;
    }

    // --- Orders Sheet Column Indices (0-based for array) ---

    const ordersSheetDescriptionColIndex = config.ordersSheet.col.description - 1; // Column A
    const ordersSheetPriceColIndex = config.ordersSheet.col.price - 1;       // Column B
    const ordersSheetCardColIndex = config.ordersSheet.col.card - 1;         // Column G
    const ordersSheetStatusColIndex = config.ordersSheet.col.status - 1;       // Column H
    const ordersSheetStatusUpdatedDateColIndex = config.ordersSheet.col.statusUpdatedDate - 1; // Column K (1-based 11 -> 0-based 10)
    // Reading up to Column K (11 columns starting from A) includes all needed cols.
    const ordersSheetRangeToRead = ordersSheet.getRange(
      ordersSheetFirstRowToConsider,
      ordersSheetDescriptionColIndex + 1, // 1-based start column (A)
      ordersSheetLastRow - ordersSheetFirstRowToConsider + 1,
      11 // Read 11 columns (A through K)
    );
    const ordersSheetValues = ordersSheetRangeToRead.getValues();

    // --- Balance Sheet Column Indices (0-based for array) ---
    // Based on screenshot: Total (A), Date (B), Description (C)
    const balanceTotalColIndex = config.balanceSheet.col.total - 1;     // Column A
    const balanceDateColIndex = config.balanceSheet.col.date - 1;      // Column B
    const balanceDescriptionColIndex = config.balanceSheet.col.description - 1; // Column C
    const balanceHeaderRow = 1; // Assuming balance sheet has a header row

    const today = new Date(); // Отримуємо об'єкт дати один раз
    // === ДОДАНО: Отримуємо часовий пояс таблиці для форматування дати ===
    const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    // ===================================================================

    const rowsForBalanceSheet = [];
    let updatesMadeInOrdersSheet = false;

    // Iterate over the rows read from Orders Sheet
    for (let i = 0; i < ordersSheetValues.length; i++) {
      const row = ordersSheetValues[i];
      const currentStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider; // Actual row number in Orders Sheet
      // const cardString = String(cardValue);

      if (!orderStatusIs(currentStatus, 'shipped')) continue;

      if (!config.cardValidator(cardValue)) continue;

      if (!descriptionIsOk(rowNumber, description)) continue;

      const ttnNumber = findNpTtnNumber(description);

      if (!ttnNumberFound(ttnNumber, rowNumber, description)) continue;

      try {
        const { statusCode: ttnStatusCode, status: ttnStatus, AfterpaymentOnGoodsCost, LastAmountTransferGM } = getTTNStatus(ttnNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber);

        if (!statusCodeIsOk(ttnStatusCode, ttnNumber, rowNumber)) continue;

        if (!paymentAmountIsOk((AfterpaymentOnGoodsCost || LastAmountTransferGM), priceValue)) continue;

        if (!orderIsReceived(ttnStatusCode, ttnStatus, ttnNumber, rowNumber)) continue;

        if (config.needsBalanceSheet) {
          // Collect data for Balance Sheet
          rowsForBalanceSheet.push([
            priceValue, // Total (Column A in Balance)
            today, // <-- Тут все ще записується об'єкт Date для Balance Sheet
            `auto_script ${ttnNumber}` // Descriptions (Column C in Balance)
          ]);
        }

        // Update Status in Orders Sheet values array
        ordersSheetValues[i][ordersSheetStatusColIndex] = 'done';

        // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy");   // Форматуємо дату
        ordersSheetValues[i][ordersSheetStatusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
        // =============================================================

        updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update

      } catch (error) {
        onGetTTNStatusError(error, rowNumber, ttnNumber);
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }

    }

    if (!updatesMadeInOrdersSheet) {
      noOrdersToUpdateFound(ordersSheetName, email, subject)
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      onSheetUpdateSuccess(ordersSheetName);
    } catch (error) {
      onSheetUpdateError(error, ordersSheetName);
    }

    if (!rowsForBalanceSheet.length) {
      noOrdersToUpdateFound(balanceSheetName, email, subject)
      return;
    }

    if (config.needsBalanceSheet) {
      // --- Write collected data to Balance Sheet ---
      try {
        // TODO move balanceLastRow and balanceRangeToWrite upside
        const balanceLastRow = balanceSheet.getLastRow();
        const balanceRangeToWrite = balanceSheet.getRange(
          balanceLastRow + 1, // Start writing in the next empty row
          balanceTotalColIndex + 1, // 1-based start column (A)
          rowsForBalanceSheet.length, // Number of rows to write
          rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
        );
        balanceRangeToWrite.setValues(rowsForBalanceSheet);

        rowsForBalanceSheet.forEach(rowForBalanceSheet => Logger.log(`${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} added to '${balanceSheetName}'`));
      } catch (error) {
        Logger.log(`Error writing data to '${balanceSheetName}': ${e}`);
        onSheetUpdateError(error, balanceSheetName);
      }
    }

  } catch (error) {
    onScriptError(error, scriptName, subject);
  }

  getLogsAndSendEmail(config.email, subject)
}