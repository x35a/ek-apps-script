function process7423Orders2() {
  const scriptName = 'process7423Orders';
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process7423Orders виконано успішно";

  try {
    const ordersSheetName = 'orderstest';
    const balanceSheetName = 'balancetest';

    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);
    const balanceSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheetName);

    if (!ordersSheet) {
      onSheetNotFound(ordersSheetName, email, subject);
      return;
    }
    if (!balanceSheet) {
      onSheetNotFound(balanceSheetName, email, subject);
      return;
    }

    const ordersSheetFirstRowToConsider = 2; // Skip header row
    const ordersSheetLastRow = ordersSheet.getLastRow()
    if (isEmptySheet(ordersSheetName, ordersSheetFirstRowToConsider, ordersSheetLastRow)) {
      getLogsAndSendEmail(email, subject)
      return;
    }

    const balanceSheetFirstRowToConsider = 2; // Skip header row
    const balanceSheetLastRow = balanceSheet.getLastRow()
    if (isEmptySheet(balanceSheetName, balanceSheetFirstRowToConsider, balanceSheetLastRow)) {
      getLogsAndSendEmail(email, subject)
      return;
    }

    // --- Orders Sheet Column Indices (0-based for array) ---
    
    const ordersSheetDescriptionColIndex = 0; // Column A
    const ordersSheetPriceColIndex = 1;       // Column B
    const ordersSheetCardColIndex = 6;         // Column G
    const ordersSheetStatusColIndex = 7;       // Column H
    const ordersSheetStatusUpdatedDateColIndex = 10; // Column K (1-based 11 -> 0-based 10)
    // Reading up to Column K (11 columns starting from A) includes all needed cols.
    const ordersSheetRangeToRead = ordersSheet.getRange(
      ordersSheetFirstRowToConsider,
      ordersSheetDescriptionColIndex + 1, // 1-based start column (A)
      ordersSheet.getLastRow() - ordersSheetFirstRowToConsider + 1,
      11 // Read 11 columns (A through K) // TODO rm getLastRow
    );
    const ordersSheetValues = ordersSheetRangeToRead.getValues();

    // --- Balance Sheet Column Indices (0-based for array) ---
    // Based on screenshot: Total (A), Date (B), Description (C)
    const balanceTotalColIndex = 0;     // Column A
    const balanceDateColIndex = 1;      // Column B
    const balanceDescriptionColIndex = 2; // Column C
    const balanceHeaderRow = 1; // Assuming balance sheet has a header row

    const loopTimeout = 1000; // Delay between API calls (ms)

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

      if (typeof cardValue !== 'string' || !cardValue.includes('7423')) continue;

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

        // Collect data for Balance Sheet
        rowsForBalanceSheet.push([
          priceValue, // Total (Column A in Balance)
          today, // <-- Тут все ще записується об'єкт Date для Balance Sheet
          `auto_script ${ttnNumber}` // Descriptions (Column C in Balance)
        ]);

        // Update Status in Orders Sheet values array
        ordersSheetValues[i][ordersSheetStatusColIndex] = 'done';

        // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy"); // Форматуємо дату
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

    // --- Write collected data to Balance Sheet ---
    try {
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

  } catch (error) {
    onScriptError(error, scriptName, subject);
  }

  // getLogsAndSendEmail(email, subject)
}