function process1048Orders_copy2() {
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process1048Orders виконано успішно";
  let logMessage = "";

  try {
    const sheetName = 'orderscopy'; // Переконайтеся, що назва таблиці правильна ('orders' або 'Sheet14')
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

    if (!sheet) {
      Logger.log(`Error: Sheet with name "${sheetName}" not found.`);
      return;
    }

    const firstRowToConsider = 2; // Skip header row
    const lastRow = sheet.getLastRow();

    if (lastRow < firstRowToConsider) {
      Logger.log("No data rows to process.");
      return;
    }

    const descriptionCol = 1;     // Column A (1-based index)
    const cardCol = 7;          // Column G (1-based index)
    const statusCol = 8;          // Column H (1-based index)
    const statusUpdatedDateCol = 11; // Column K (1-based index)
    const loopTimeout = 1000; // Пауза в мілісекундах

    const rangeToRead = sheet.getRange(firstRowToConsider, descriptionCol, lastRow - firstRowToConsider + 1, statusUpdatedDateCol - descriptionCol + 1);
    const values = rangeToRead.getValues(); // Get all values as a 2D array

    const descriptionColIndex = descriptionCol - 1;
    const cardColIndex = cardCol - 1;
    const statusColIndex = statusCol - 1;
    const statusUpdatedDateColIndex = statusUpdatedDateCol - 1;

    let updatesMade = false;
    const today = new Date(); // Отримуємо об'єкт дати один раз
    const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); // Отримуємо часовий пояс таблиці

    for (let i = 0; i < values.length; i++) {
      const row = values[i];
      const currentStatus = row[statusColIndex];
      const description = row[descriptionColIndex];
      const cardValue = row[cardColIndex];
      const rowNumber = i + firstRowToConsider;
      const cardString = String(cardValue);

      if (!currentStatus || typeof currentStatus !== 'string' || currentStatus.toLowerCase() !== 'shipped') continue;

      if (cardString.includes('7423')) continue;

      if (!description || typeof description !== 'string') {
        Logger.log(`Row ${rowNumber}: Status and Card ok, but description is empty or not a string.`);
        continue;
      }

      const ttn = common.findNpTtnNumber(description)

      if (!ttn) {
        Logger.log(`Row ${rowNumber}: Status and Card ok, but no TTN (20...) found in description: "${description}"`);
        continue;
      }

      try {
        const { statusCode: ttnStatusCode, status: ttnStatus } = getTTNStatus(ttn); // <-- Виклик вашої функції API
        const ttnLogMessage = (ttn, ttnStatus, ttnStatusCode, rowNumber) => `TTN: ${ttn} ${ttnStatus} TTN Status Code: ${ttnStatusCode} Row: ${rowNumber}`;

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        if (ttnStatusCode === null || ttnStatusCode === undefined) {
          Logger.log(`TTN: ${ttn} Row: ${rowNumber} StatusCode null/undefined: ${ttnStatusCode}`);
          continue;
        }

        if (typeof ttnStatusCode !== 'string') {
          Logger.log(`TTN: ${ttn} Row: ${rowNumber} The type of 'ttnStatusCode' is: ${typeof ttnStatusCode} but 'string' is expected`);
          continue;
        }

        if (ttnStatusCode !== '9' && ttnStatusCode !== '10' && ttnStatusCode !== '11') {
          Logger.log(ttnLogMessage(ttn, ttnStatus, ttnStatusCode, rowNumber));
          continue;
        }

        // Оновлюємо статус
        row[statusColIndex] = 'done';

        // === ЗМІНЕНО: ФОРМАТУЄМО ДАТУ В РЯДОК з форматом дд/мм/рррр ===
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy"); // Встановлено формат дд/мм/рррр
        row[statusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
        // ============================================================

        updatesMade = true; // Відзначаємо, що були зміни

        Logger.log(ttnLogMessage(ttn, ttnStatus, ttnStatusCode, rowNumber));

      } catch (e) {
        Logger.log(`Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttn}: ${e}`);
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }

    }

    if (!updatesMade) {
      Logger.log("No 'shipped' orders found that needed status and date update.");
      return;
    }

    try {
      // Записуємо змінений масив назад у вихідний діапазон
      rangeToRead.setValues(values);
      Logger.log(`Successfully updated statuses and dates in '${sheetName}'.`);
    } catch (e) {
      Logger.log(`Error writing values back to '${sheetName}': ${e}`);
    }

  } catch (error) {
    subject = "❌ Помилка у скрипті process1048Orders";
    Logger.log("❌ Загальна помилка: " + error);
  }

  // Отримуємо всі логи та надсилаємо результат на пошту
  logMessage = Logger.getLog();
  logMessage = common.cleanLogPrefix(logMessage); // Очищення та форматування логів
  common.sendEmail(email, subject, logMessage);
}