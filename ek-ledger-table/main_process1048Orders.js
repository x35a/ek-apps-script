function process1048Orders() {
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process1048Orders виконано успішно";
  let logMessage = "";

  try {
    const sheetName = 'orders'; // Переконайтеся, що назва таблиці правильна ('orders' або 'Sheet14')
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

    if (!sheet) {
      Logger.log(`Error: Sheet with name "${sheetName}" not found.`);
      return;
    }

    const firstRowToConsider = 2; // Skip header row
    const descriptionCol = 1;     // Column A (1-based index)
    const cardCol = 7;          // Column G (1-based index)
    const statusCol = 8;          // Column H (1-based index)
    const statusUpdatedDateCol = 11; // Column K (1-based index)

    const loopTimeout = 1000; // Пауза в мілісекундах

    const lastRow = sheet.getLastRow();
    if (lastRow < firstRowToConsider) {
      Logger.log("No data rows to process.");
      return;
    }

    const rangeToRead = sheet.getRange(firstRowToConsider, descriptionCol, lastRow - firstRowToConsider + 1, statusUpdatedDateCol - descriptionCol + 1);
    const values = rangeToRead.getValues(); // Get all values as a 2D array

    const descriptionColIndex = descriptionCol - 1;
    const cardColIndex = cardCol - 1;
    const statusColIndex = statusCol - 1;
    const statusUpdatedDateColIndex = statusUpdatedDateCol - 1;

    const ttnRegex = /\b(20\d{12})\b/;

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

      // Фільтруємо рядки: статус 'shipped' І Card НЕ містить '7423'
      if (currentStatus && typeof currentStatus === 'string' && currentStatus.toLowerCase() === 'shipped' &&
          !cardString.includes('7423')) {

          // Logger.log(`Row ${rowNumber}: Status is 'shipped' and Card ('${cardString}') does not contain '7423'. Processing...`);

          if (description && typeof description === 'string') {
              const match = description.match(ttnRegex);

              if (match && match[1]) {
                const ttn = match[1];

                try {
                  const {statusCode: ttnStatusCode, status: ttnStatus} = getTTNStatus(ttn); // <-- Виклик вашої функції API

                  // ДОДАЄМО ТАЙМАУТ ПІСЛЯ ВИКЛИКУ API
                  if (loopTimeout > 0) {
                     Utilities.sleep(loopTimeout);
                  }

                  // Перевірка статусу API (як рядок)
                  if (typeof ttnStatusCode === 'string' && (ttnStatusCode === '9' || ttnStatusCode === '10' || ttnStatusCode === '11')) {
                    // Logger.log(`Row ${rowNumber}: TTN ${ttn} has string status '${ttnStatus}'. Changing status to 'done' and adding date.`);
                    Logger.log(`TTN: ${ttn} Row: ${rowNumber}`);
                    Logger.log(ttnStatus);

                      // Оновлюємо статус
                    row[statusColIndex] = 'done';

                      // === ЗМІНЕНО: ФОРМАТУЄМО ДАТУ В РЯДОК з форматом дд/мм/рррр ===
                    const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy"); // Встановлено формат дд/мм/рррр
                    row[statusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
                      // ============================================================

                    updatesMade = true; // Відзначаємо, що були зміни

                  } else {
                      // Логуємо, якщо статус не завершений або API повернув щось інше
                     if (ttnStatusCode !== null && ttnStatusCode !== undefined) {
                        // Logger.log(`Row ${rowNumber}: TTN ${ttn} has string status '${ttnStatus}'. No change needed.`);
                        Logger.log(`TTN: ${ttn} Row: ${rowNumber}`);
                        Logger.log(ttnStatus);    
                     } else {
                        // Logger.log(`Row ${rowNumber}: getTTNStatus for TTN ${ttn} returned null/undefined. No change needed.`);
                        Logger.log(`TTN: ${ttn} Row: ${rowNumber}`);
                        Logger.log(`StatusCode null/undefined: ${ttnStatusCode}`);
                     }
                  }

                } catch (e) {
                  Logger.log(`Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttn}: ${e}`);
                  // Пауза після помилки API
                   if (loopTimeout > 0) {
                    //  Logger.log(`Pausing after error for ${loopTimeout} ms...`);
                     Utilities.sleep(loopTimeout);
                   }
                }

              } else {
                 Logger.log(`Row ${rowNumber}: Status and Card ok, but no TTN (20...) found in description: "${description}"`);
              }
          } else {
             Logger.log(`Row ${rowNumber}: Status and Card ok, but description is empty or not a string.`);
          }
      } else {
          // Логуємо, якщо рядок пропущено через фільтр
          // if (String(currentStatus).toLowerCase() === 'shipped' && cardString.includes('7423')) {
          //      Logger.log(`Row ${rowNumber}: Skipping because Status is 'shipped' but Card contains '7423' (Card: '${cardString}').`);
          // }
          // Рядки зі статусом, відмінним від 'shipped', пропускаємо мовчки
      }
    }

    // --- Запис оновлених даних у таблицю ---
    if (updatesMade) {
        // Logger.log(`Found orders in '${sheetName}' that need status and date update to 'done'.`);
        try {
            // Записуємо змінений масив назад у вихідний діапазон
            rangeToRead.setValues(values);
            Logger.log(`Successfully updated statuses and dates in '${sheetName}'.`);

            // Блок форматування дати видалено, оскільки записуємо вже форматований рядок

        } catch (e) {
            Logger.log(`Error writing values back to '${sheetName}': ${e}`);
        }
    } else {
        Logger.log("No 'shipped' orders without '7423' in Card found that needed status and date update.");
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