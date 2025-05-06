function process1048Orders2() {
  const scriptName = "process1048Orders";
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process1048Orders виконано успішно";

  try {
    const ordersSheetName = 'orderstest';
    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);

    if (!ordersSheet) {
      onSheetNotFound(ordersSheetName, email, subject);
      return;
    }

    const ordersSheetFirstRowToConsider = 2; // Skip header row
    const ordersSheetLastRow = ordersSheet.getLastRow();

    if (isEmptySheet(ordersSheetName, ordersSheetFirstRowToConsider, ordersSheetLastRow)) {
      getLogsAndSendEmail(email, subject)
      return;
    }

    const descriptionCol = 1;     // Column A (1-based index)
    const cardCol = 7;          // Column G (1-based index)
    const statusCol = 8;          // Column H (1-based index)
    const statusUpdatedDateCol = 11; // Column K (1-based index)
    const loopTimeout = 1000; // Пауза в мілісекундах
    const priceCol = 2;

    const rangeToRead = ordersSheet.getRange(ordersSheetFirstRowToConsider, descriptionCol, ordersSheetLastRow - ordersSheetFirstRowToConsider + 1, statusUpdatedDateCol - descriptionCol + 1);
    const values = rangeToRead.getValues(); // Get all values as a 2D array

    const descriptionColIndex = descriptionCol - 1;
    const cardColIndex = cardCol - 1;
    const statusColIndex = statusCol - 1;
    const statusUpdatedDateColIndex = statusUpdatedDateCol - 1;
    const priceColIndex = priceCol - 1;

    let updatesMade = false;
    const today = new Date(); // Отримуємо об'єкт дати один раз
    const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); // Отримуємо часовий пояс таблиці

    for (let i = 0; i < values.length; i++) {
      const row = values[i];
      const currentStatus = row[statusColIndex];
      const description = row[descriptionColIndex];
      const cardValue = row[cardColIndex]; // type: string // "wfp, 1048, 4805, cash"
      const priceValue = row[priceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider;
      // const cardString = String(cardValue);

      if (!orderStatusIs(currentStatus, 'shipped')) continue;

      if (typeof cardValue !== 'string' || cardValue.includes('7423')) continue;

      if (!descriptionIsOk(rowNumber, description)) continue;

      const ttnNumber = findNpTtnNumber(description)

      if (!ttnNumberFound(ttnNumber, rowNumber, description)) continue;

      try {
        const { statusCode: ttnStatusCode, status: ttnStatus, AfterpaymentOnGoodsCost, LastAmountTransferGM } = getTTNStatus(ttnNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber);

        if (!statusCodeIsOk(ttnStatusCode, ttnNumber, rowNumber)) continue;

        if (!paymentAmountIsOk((AfterpaymentOnGoodsCost || LastAmountTransferGM), priceValue)) continue;

        if (!orderIsReceived(ttnStatusCode, ttnStatus, ttnNumber, rowNumber)) continue;

        // Оновлюємо статус
        row[statusColIndex] = 'done';

        // === ЗМІНЕНО: ФОРМАТУЄМО ДАТУ В РЯДОК з форматом дд/мм/рррр ===
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy"); // Встановлено формат дд/мм/рррр
        row[statusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
        // ============================================================

        updatesMade = true; // Відзначаємо, що були зміни

      } catch (error) {
        onGetTTNStatusError(error, rowNumber, ttnNumber);
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }

    }

    if (!updatesMade) {
      noOrdersToUpdateFound(ordersSheetName, email, subject);
      return;
    }

    try {
      // Записуємо змінений масив назад у вихідний діапазон
      rangeToRead.setValues(values);
      onSheetUpdateSuccess(ordersSheetName);
    } catch (error) {
      onSheetUpdateError(error, ordersSheetName);
    }

  } catch (error) {
    onScriptError(error, scriptName, subject);
  }

  getLogsAndSendEmail(email, subject)
}