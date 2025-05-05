function onSheetNotFound(sheetName, email, subject) {
    Logger.log(`Error: Sheet with name "${sheetName}" not found.`);
    getLogsAndSendEmail(email, subject);
    return
}

function isEmptySheet(sheetName, firstRowToConsider, lastRow) {
    if (lastRow < firstRowToConsider) {
        Logger.log(`Sheet: ${sheetName} No data rows to process.`);
        return true;
    }
    else {
        return false;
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
    logTtnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber) // log anyway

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