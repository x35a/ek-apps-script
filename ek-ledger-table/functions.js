
const func = {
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

    orderStatusIs(orderStatus, expectedOrderStatus) {
        return orderStatus && typeof orderStatus === 'string' && orderStatus.toLowerCase() === expectedOrderStatus;
    },

    descriptionIsOk(rowNumber, description, config) {
        if (!description || typeof description !== 'string') {
            Logger.log(config.log.descriptionIsNotOk(rowNumber, description));
            return false;
        }
        return true;
    },

    npTtnNumberFound(ttnNumber, rowNumber, description, config) {
        if (!ttnNumber) {
            Logger.log(config.log.npTtnNumberNotFound(rowNumber, description));
            return false;
        }
        return true;
    },

    logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber) {
        Logger.log(config.log.ttnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber));
        return;
    },

    statusCodeIsOk(ttnStatusCode, ttnNumber, rowNumber) {
        if (ttnStatusCode === null || ttnStatusCode === undefined) {
            Logger.log(config.log.statusCodeIsNotOk(ttnStatusCode, ttnNumber, rowNumber));
            return false
        }
        if (typeof ttnStatusCode !== 'string') {
            Logger.log(config.log.statusCodeIsNotOk(ttnStatusCode, ttnNumber, rowNumber));
            return false;
        }
        return true;
    },

    orderIsReceived(ttnStatusCode) {
        if (ttnStatusCode === '9' || ttnStatusCode === '10' || ttnStatusCode === '11') {
            return true;
        }
        return false;
    },

    paymentAmountIsOk(ttnAmount, sheetPriceValue) {
        // TODO skip error if ttnAmount is "" but orderstatus if wfp of prepay or prompay

        // Зберігаємо оригінальні значення для логування
        const originalAmount = ttnAmount;
        const originalPriceValue = sheetPriceValue;

        // Прибираємо лише пробіли
        let str = (ttnAmount || '').toString().replace(/\s/g, '');
        let priceStr = (sheetPriceValue || '').toString().replace(/\s/g, '');

        // Перевірка на збіг значень (без пробілів)
        if (str !== priceStr) {
            Logger.log(`Можлива помилка в сумі оплати: значення не збігаються (ttnAmount: "${originalAmount}", sheetPriceValue: "${originalPriceValue}")`);
            return false;
        }

        // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
        let digits = str.replace(/\D/g, '');

        if (digits.length === 0) {
            Logger.log(`Можлива помилка в сумі оплати: сума порожня або не містить цифр (ttnAmount: "${originalAmount}")`);
            return false;
        }

        if (digits.length > 4) {
            return true;
        }

        if (digits.length < 4) {
            Logger.log(`Можлива помилка в сумі оплати: ${originalAmount}`);
            return false;
        }

        // digits.length === 4
        if (parseInt(digits[0], 10) < 3) {
            Logger.log(`Можлива помилка в сумі оплати: ${originalAmount}`);
            return false;
        }

        return true;
    }
};
