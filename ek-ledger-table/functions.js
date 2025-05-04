function sheetNotFound (sheetName) {
    Logger.log(`Error: Sheet with name "${sheetName}" not found.`);
}

function isEmptySheet (sheetName, firstRowToConsider, lastRow) {
    if (lastRow < firstRowToConsider) {
        Logger.log(`Sheet: ${sheetName} No data rows to process.`);
        return true;
    }
    else {
        return false;
    }
}