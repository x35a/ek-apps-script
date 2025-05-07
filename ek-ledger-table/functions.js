function functions() {
    // TODO move outer functions here

    return {
        getSheet(sheetName, config) {
            try {
                const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

                if (!sheet) {
                    Logger.log(config.log.sheetNotFound(sheetName));
                    return
                }

                const firstRowToConsider = config.firstDataRow;
                const lastRow = sheet.getLastRow();

                if (lastRow < firstRowToConsider) {
                    Logger.log(config.log.isEmptySheet(sheetName));
                    return
                }

                return { sheet, firstRowToConsider, lastRow };

            } catch (error) {
                Logger.log(`Error: in getSheet() function ${error}`);
                return
            }
        },

        paymentAmountIsOk(rowNumber, ttnAmount, sheetPriceValue, cardValue) {
            // Special cases for empty ttnAmount
            if (!ttnAmount && (cardValue.toLowerCase().includes('wfp') ||
                cardValue.toLowerCase().includes('prepay') ||
                cardValue.toLowerCase().includes('промоплата'))) {
                return true;
            }

            // Зберігаємо оригінальні значення для логування
            const originalAmount = ttnAmount;
            const originalPriceValue = sheetPriceValue;

            // Прибираємо лише пробіли
            let str = (ttnAmount || '').toString().replace(/\s/g, '');
            let priceStr = (sheetPriceValue || '').toString().replace(/\s/g, '');

            // Перевірка на збіг значень (без пробілів)
            if (str !== priceStr) {
                Logger.log(`Row: ${rowNumber} Можлива помилка в сумі оплати: значення не збігаються (ttnAmount: "${originalAmount}", sheetPriceValue: "${originalPriceValue}")`);
                return false;
            }

            // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
            let digits = str.replace(/\D/g, '');

            if (digits.length === 0) {
                Logger.log(`Row: ${rowNumber} Можлива помилка в сумі оплати: сума порожня або не містить цифр (ttnAmount: "${originalAmount}")`);
                return false;
            }

            if (digits.length > 4) {
                return true;
            }

            if (digits.length < 4) {
                Logger.log(`Row: ${rowNumber} Можлива помилка в сумі оплати ttnAmount: ${originalAmount}`);
                return false;
            }

            // digits.length === 4
            if (parseInt(digits[0], 10) < 3) {
                Logger.log(`Row: ${rowNumber} Можлива помилка в сумі оплати ttnAmount: ${originalAmount}`);
                return false;
            }

            return true;
        }
    };
}
