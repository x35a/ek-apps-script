/**
 * Головний файл для обробки замовлень на основі конфігурації
 * Використовує ORDER_PROCESSORS_CONFIG для визначення специфічної поведінки
 */

/**
 * Обробляє замовлення відповідно до заданого типу
 * @param {string} orderType - Тип замовлення ('7423' або 'other')
 */
function processOrders(orderType) {
  const config = ORDER_PROCESSORS_CONFIG[orderType];
  
  const email = "ros.g6w@gmail.com";
  let subject = `✅ Скрипт ${config.scriptName} виконано успішно`;

  try {
    const ordersSheetName = 'orderstest';
    const balanceSheetName = 'balancetest';

    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);
    
    // Таблиця балансу потрібна тільки якщо вказано в конфігурації
    const balanceSheet = config.needsBalanceSheet ? 
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheetName) : null;

    if (!ordersSheet) {
      onSheetNotFound(ordersSheetName, email, subject);
      return;
    }
    
    // Перевіряємо таблицю балансу тільки якщо вона потрібна
    if (config.needsBalanceSheet && !balanceSheet) {
      onSheetNotFound(balanceSheetName, email, subject);
      return;
    }

    const ordersSheetFirstRowToConsider = 2; // Skip header row
    const ordersSheetLastRow = ordersSheet.getLastRow();
    
    if (isEmptySheet(ordersSheetName, ordersSheetFirstRowToConsider, ordersSheetLastRow)) {
      getLogsAndSendEmail(email, subject);
      return;
    }

    // Перевіряємо таблицю балансу тільки якщо вона потрібна
    if (config.needsBalanceSheet) {
      const balanceSheetFirstRowToConsider = 2; // Skip header row
      const balanceSheetLastRow = balanceSheet.getLastRow();
      if (isEmptySheet(balanceSheetName, balanceSheetFirstRowToConsider, balanceSheetLastRow)) {
        getLogsAndSendEmail(email, subject);
        return;
      }
    }

    // --- Orders Sheet Column Indices (0-based for array) ---
    const ordersSheetDescriptionColIndex = 0; // Column A
    const ordersSheetPriceColIndex = 1;       // Column B
    const ordersSheetCardColIndex = 6;        // Column G
    const ordersSheetStatusColIndex = 7;      // Column H
    const ordersSheetStatusUpdatedDateColIndex = 10; // Column K
    
    // Reading up to Column K (11 columns starting from A) includes all needed cols.
    const ordersSheetRangeToRead = ordersSheet.getRange(
      ordersSheetFirstRowToConsider,
      1, // 1-based start column (A)
      ordersSheet.getLastRow() - ordersSheetFirstRowToConsider + 1,
      11 // Read 11 columns (A through K)
    );
    const ordersSheetValues = ordersSheetRangeToRead.getValues();

    // Параметри таблиці балансу - тільки якщо вона потрібна
    let balanceTotalColIndex, balanceDateColIndex, balanceDescriptionColIndex;
    if (config.needsBalanceSheet) {
      balanceTotalColIndex = 0;     // Column A
      balanceDateColIndex = 1;      // Column B
      balanceDescriptionColIndex = 2; // Column C
    }

    const loopTimeout = 1000; // Delay between API calls (ms)

    const today = new Date(); 
    const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();

    const rowsForBalanceSheet = [];
    let updatesMade = false;

    // Iterate over the rows read from Orders Sheet
    for (let i = 0; i < ordersSheetValues.length; i++) {
      const row = ordersSheetValues[i];
      const currentStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider; // Actual row number in Orders Sheet

      // Перевіряємо статус
      if (!orderStatusIs(currentStatus, 'shipped')) continue;

      // Перевіряємо номер карти в залежності від налаштувань
      if (!config.cardValidator(cardValue)) continue;

      if (!descriptionIsOk(rowNumber, description)) continue;

      const ttnNumber = findNpTtnNumber(description);

      if (!ttnNumberFound(ttnNumber, rowNumber, description)) continue;

      try {
        const { statusCode: ttnStatusCode, status: ttnStatus, AfterpaymentOnGoodsCost, LastAmountTransferGM } = getTTNStatus(ttnNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        // Логування згідно з конфігурацією
        if (config.shouldLogTTN) {
          logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber);
        }
        
        if (!statusCodeIsOk(ttnStatusCode, ttnNumber, rowNumber)) continue;

        // Перевірка суми платежу згідно з конфігурацією
        if (config.validatePayment && !paymentAmountIsOk((AfterpaymentOnGoodsCost || LastAmountTransferGM), priceValue)) continue;

        if (!orderIsReceived(ttnStatusCode, ttnStatus, ttnNumber, rowNumber)) continue;

        // Збір даних для Balance Sheet згідно з конфігурацією
        if (config.updateBalanceSheet) {
          rowsForBalanceSheet.push([
            priceValue, // Total (Column A in Balance)
            today, // Date object for Balance Sheet
            `auto_script ${ttnNumber}` // Descriptions (Column C in Balance)
          ]);
        }

        // Оновлюємо статус
        row[ordersSheetStatusColIndex] = 'done';

        // Форматуємо дату в рядок
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy");
        row[ordersSheetStatusUpdatedDateColIndex] = todayFormattedString;

        updatesMade = true;

      } catch (error) {
        onGetTTNStatusError(error, rowNumber, ttnNumber);
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }
    }

    if (!updatesMade) {
      noOrdersToUpdateFound(ordersSheetName, email, subject);
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      onSheetUpdateSuccess(ordersSheetName);
    } catch (error) {
      onSheetUpdateError(error, ordersSheetName);
    }

    // Записуємо дані в таблицю балансу згідно з конфігурацією
    if (config.updateBalanceSheet && rowsForBalanceSheet.length > 0) {
      try {
        const balanceLastRow = balanceSheet.getLastRow();
        const balanceRangeToWrite = balanceSheet.getRange(
          balanceLastRow + 1, // Start writing in the next empty row
          balanceTotalColIndex + 1, // 1-based start column (A)
          rowsForBalanceSheet.length, // Number of rows to write
          rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
        );
        balanceRangeToWrite.setValues(rowsForBalanceSheet);

        rowsForBalanceSheet.forEach(rowForBalanceSheet => 
          Logger.log(`${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} added to '${balanceSheetName}'`));
      } catch (error) {
        onSheetUpdateError(error, balanceSheetName);
      }
    } else if (config.updateBalanceSheet && rowsForBalanceSheet.length === 0) {
      noOrdersToUpdateFound(balanceSheetName, email, subject);
      return;
    }

  } catch (error) {
    onScriptError(error, config.scriptName, subject);
  }

  // Відправляємо листа згідно з конфігурацією
  if (config.sendEmailAfterProcess) {
    getLogsAndSendEmail(email, subject);
  }
}
