function process7423Orders2() {
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process7423Orders виконано успішно";

  try {
    const ordersSheetName = 'orderstest';
    const balanceSheetName = 'balancetest';

    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);
    const balanceSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheetName);

    if (!ordersSheet) {
      sheetNotFound(ordersSheetName)
      getLogsAndSendEmail(email, subject)
      return;
    }
    if (!balanceSheet) {
      sheetNotFound(balanceSheetName)
      getLogsAndSendEmail(email, subject)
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
      11 // Read 11 columns (A through K)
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

    // Logger.log(`Processing ordersSheet rows from ${ordersSheetFirstDataRow} to ${ordersSheet.getLastRow()}`);

    // Iterate over the rows read from Orders Sheet
    for (let i = 0; i < ordersSheetValues.length; i++) {
      const row = ordersSheetValues[i];
      const currentStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider; // Actual row number in Orders Sheet
      const cardString = String(cardValue);

      if (!currentStatus || typeof currentStatus !== 'string' || currentStatus.toLowerCase() !== 'shipped') continue;

      if (!cardString.includes('7423')) continue;

      if (!description || typeof description !== 'string') {
        Logger.log(`Row ${rowNumber}: Status and Card ok, but description is empty or not a string.`);
        continue;
      }

      const ttnNumber = findNpTtnNumber(description);

      if (!ttnNumber) {
        Logger.log(`Row ${rowNumber}: Status and Card ok, but no TTN (20...) found in description: "${description}"`);
        continue;
      }

      try {
        const { statusCode: ttnStatusCode, status: ttnStatus } = getTTNStatus(ttnNumber); // <-- Calls your function
        const ttnLogMessage = (ttnNumber, ttnStatus, ttnStatusCode, rowNumber) => `TTN: ${ttnNumber} ${ttnStatus} TTN Status Code: ${ttnStatusCode} Row: ${rowNumber}`;

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        if (ttnStatusCode === null || ttnStatusCode === undefined) {
          Logger.log(`TTN: ${ttnNumber} Row: ${rowNumber} StatusCode null/undefined: ${ttnStatusCode}`);
          continue;
        }

        if (typeof ttnStatusCode !== 'string') {
          Logger.log(`TTN: ${ttnNumber} Row: ${rowNumber} The type of 'ttnStatusCode' is: ${typeof ttnStatusCode} but 'string' is expected`);
          continue;
        }

        if (ttnStatusCode !== '9' && ttnStatusCode !== '10' && ttnStatusCode !== '11') {
          Logger.log(ttnLogMessage(ttnNumber, ttnStatus, ttnStatusCode, rowNumber));
          continue;
        }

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

        Logger.log(ttnLogMessage(ttnNumber, ttnStatus, ttnStatusCode, rowNumber));

      } catch (e) {
        Logger.log(`Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttnNumber}: ${e}`);
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }

    }

    if (!updatesMadeInOrdersSheet) {
      Logger.log(`No orders in '${ordersSheetName}' needed status update to 'done'.`);
      getLogsAndSendEmail(email, subject)
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      Logger.log(`Successfully updated statuses and dates in '${ordersSheetName}'.`);
    } catch (e) {
      Logger.log(`Error writing status values back to '${ordersSheetName}': ${e}`);
    }

    if (!rowsForBalanceSheet.length) {
      Logger.log(`No data to be added to '${balanceSheetName}'.`);
      getLogsAndSendEmail(email, subject)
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
    } catch (e) {
      Logger.log(`Error writing data to '${balanceSheetName}': ${e}`);
    }

  } catch (error) {
    subject = "❌ Помилка у скрипті process7423Orders";
    Logger.log("❌ Загальна помилка: " + error);
  }

  getLogsAndSendEmail(email, subject)
}