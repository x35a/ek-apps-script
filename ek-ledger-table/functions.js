function getSheet(sheetName, config) {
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

        return {sheet, firstRowToConsider, lastRow};

    } catch (error) {
        Logger.log(`Error: in getSheet() function ${error}`);
        return
    }
}

function orderStatusIs(orderStatus, expectedOrderStatus) {
    return orderStatus && typeof orderStatus === 'string' && orderStatus.toLowerCase() === expectedOrderStatus;
}

function descriptionIsOk(rowNumber, description) {
    if (!description || typeof description !== 'string') {
        Logger.log(`Row: ${rowNumber} Description is empty or not a string.`);
        return false;
    }
    return true;
}

function ttnNumberFound(ttnNumber, rowNumber, description) {
    if (ttnNumber) {
        return true
    }
    else {
        Logger.log(`Row: ${rowNumber} No TTN (20...) found in description: "${description}"`);
        return false;
    }
}

function logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber) {
    Logger.log(`TTN: ${ttnNumber} ${ttnStatus} TTN Status Code: ${ttnStatusCode} Row: ${rowNumber}`);
    return;
}

function statusCodeIsOk(ttnStatusCode, ttnNumber, rowNumber) {
    if (ttnStatusCode === null || ttnStatusCode === undefined) {
        Logger.log(`TTN: ${ttnNumber} Row: ${rowNumber} StatusCode null/undefined: ${ttnStatusCode}`);
        return false
    }
    else if (typeof ttnStatusCode !== 'string') {
        Logger.log(`TTN: ${ttnNumber} Row: ${rowNumber} The type of 'ttnStatusCode' is: ${typeof ttnStatusCode} but 'string' is expected`);
        return false;
    }
    else {
        return true;
    }
}

function orderIsReceived(ttnStatusCode, ttnStatus, ttnNumber, rowNumber) {
    if (ttnStatusCode === '9' || ttnStatusCode === '10' || ttnStatusCode === '11') {
        return true;
    }
    else {
        return false;
    }
}

function onGetTTNStatusError (error, rowNumber, ttnNumber) {
    Logger.log(`Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttnNumber}: ${error}`);
    return;
}

function noOrdersToUpdateFound (sheetName, email, subject) {
    Logger.log(`No values in '${sheetName}' needed update.`);
    getLogsAndSendEmail(email, subject);
    return;
}

function onSheetUpdateSuccess (sheetName) {
    Logger.log(`Successfully updated statuses and dates in '${sheetName}'.`);
}

function onSheetUpdateError (error, sheetName) {
    Logger.log(`Error writing values to '${sheetName}': ${error}`);
}

function onScriptError (error, scriptName, subject) {
    subject = `❌ Помилка у скрипті ${scriptName}`;
    Logger.log(`❌ Загальна помилка: ${error}`);
    return;
}

function paymentAmountIsOk(ttnAmount, sheetPriceValue) {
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