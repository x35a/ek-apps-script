function extractPrices() {
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт extractPrices виконано успішно";
  let logMessage = "";

  try {
    // основна логіка
    const sheetName = 'modelURL'
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = spreadsheet.getSheetByName(sheetName);

    const lastRow = sheet.getLastRow();
    const firstRowToConsider = 2;
    const priceColumn = 3; // Column C 
    const urlColumn = 4; // Column D
    const regexColumn = 5; // Column E
    const loopTimeout = 1500;

    const rowIndices = Array.from({ length: lastRow - firstRowToConsider + 1 }, (_, index) => firstRowToConsider + index); // [2, 3, 4, .. lastRowIndex]

    const visibleRowsData = rowIndices
      .filter(rowIndex => !sheet.isRowHiddenByFilter(rowIndex))
      .map(rowIndex => {
        const urlCellVal = sheet.getRange(rowIndex, urlColumn).getValue();
        const priceRange = sheet.getRange(rowIndex, priceColumn);
        const regexCellVal = sheet.getRange(rowIndex, regexColumn).getValue();
        return { urlCellVal, priceRange, regexCellVal };
      });

    for (let i = 0; i < visibleRowsData.length; i++) {
      const url = visibleRowsData[i].urlCellVal;
      let price = '';

      try {
        const response = UrlFetchApp.fetch(url);
        const htmlContent = response.getContentText();
        const priceMatch = matchPrice(htmlContent, visibleRowsData[i].regexCellVal)

        if (priceMatch && priceMatch[1]) {
          price = parseFloat(priceMatch[1].replace(/\s/g, '').replace(',', '.'));
          Logger.log(`✅ Ціна: ${price} → [${url}] `);
        } else {
          price = 'Price not found';
          Logger.log(`⚠️ [${url}] → Ціна не знайдена`);
        }

      } catch (e) {
        price = 'Error fetching URL: ' + e;
        Logger.log(`❌ [${url}] → Помилка: ${e}`);
      }

      visibleRowsData[i].priceVal = price;
      Utilities.sleep(loopTimeout);
    }

    visibleRowsData.forEach((rowData) => {
      rowData.priceRange.setValue(rowData.priceVal);
    });

    Logger.log('🎉 Усі ціни оброблено.');

  } catch (error) {
    subject = "❌ Помилка у скрипті extractPrices";
    Logger.log("❌ Загальна помилка: " + error);
  }

  // Отримуємо всі логи
  logMessage = Logger.getLog();
  logMessage = common.cleanLogPrefix(logMessage); // Очищення та форматування логів
  // Надсилаємо результат на пошту
  common.sendEmail(email, subject, logMessage);
}

function matchPrice(htmlStr, regexStr) {
  htmlStr = htmlStr.replace(/[\n\t]/g, '');
  const priceRegex = new RegExp(regexStr);
  return htmlStr.match(priceRegex);
}
