function getConfig() {
    return {
        common: {
            email: "ros.g6w@gmail.com",
            subjectOnSuccess: (scriptName) => `✅ Скрипт ${scriptName} виконано успішно`,
            subjectOnError: (scriptName) => `❌ Помилка у скрипті ${scriptName}`,

            ordersSheet: {
                name: 'orderstest',
                col: {
                    description: 1, // Column A
                    price: 2, // Column B
                    card: 7, // Column G
                    status: 8, // Column H
                    statusUpdatedDate: 11 // Column K
                }
            },

            balanceSheet: {
                name: 'balancetest',
                col: {
                    total: 1, // Column A
                    date: 2, // Column B
                    description: 3 // Column C
                }
            },

            firstDataRow: 2, // Skip header row
            loopTimeout: 1000, // Delay between API calls in ms
        },

        cardPattern: {
            card7423: {
                card: '7423',
                scriptName: 'process7423Orders',
                cardValidator: function (card) {
                    return typeof card === 'string' && card.includes('7423');
                },
                needsBalanceSheet: true,
                card7423LastTransactionStatusIsOk: (rowNumber, LastTransactionStatusGM, LastCreatedOnTheBasisDocumentType) => {
                    Logger.log(`Row: ${rowNumber} LastTransactionStatusGM: ${LastTransactionStatusGM || 'статус відсутній'} LastCreatedOnTheBasisDocumentType: ${LastCreatedOnTheBasisDocumentType || 'статус відсутній'}`);
                    return LastTransactionStatusGM === 'Видача';
                }
            },
            card1048: {
                card: '1048',
                scriptName: 'process1048Orders',
                cardValidator: function (card) {
                    return typeof card === 'string' && !card.includes('7423');
                },
                needsBalanceSheet: false,
                card7423LastTransactionStatusIsOk: (rowNumber, LastTransactionStatusGM, LastCreatedOnTheBasisDocumentType) => { return true; }
            }
        },

        log: {
            ttnParams: (ttnNumber, ttnStatus, ttnStatusCode, rowNumber) => `Row: ${rowNumber} TTN: ${ttnNumber} ${ttnStatus} TTN Status Code: ${ttnStatusCode}`,
            sheetNotFound: (sheetName) => `Error: Sheet with name "${sheetName}" not found.`,
            isEmptySheet: (sheetName) => `Sheet: ${sheetName} No data rows to process.`,
            descriptionIsNotOk: (rowNumber, description) => `Row: ${rowNumber} Description is empty or not a string: "${description}"`,
            npTtnNumberNotFound: (rowNumber, description) => `Row: ${rowNumber} No NP TTN number (20...) found in description: "${description}"`,
            statusCodeIsNotOk: (ttnStatusCode, ttnNumber, rowNumber) => `TTN: ${ttnNumber} Row: ${rowNumber} StatusCode null/undefined: ${ttnStatusCode}`,
            noOrdersToUpdateFound: (sheetName) => `No values in '${sheetName}' needed update.`,
            onGetTTNStatusError: (error, rowNumber, ttnNumber) => `Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttnNumber}: ${error}`,
            onSheetUpdateSuccess: (sheetName) => `Successfully updated statuses and dates in '${sheetName}'.`,
            onSheetUpdateError: (error, sheetName) => `Error writing values to '${sheetName}': ${error}`,
            onScriptError: (error, scriptName) => `❌ Загальна помилка: Скрипт ${scriptName} виконано з помилкою ${error}`,
            ttnDataIsNull: (rowNumber, ttnNumber) => `Row: ${rowNumber} Skip row due to null from getTTNStatus(${ttnNumber})`,
        },

        createNew(cardPattern) {
            return {
                ...this.common,
                ...cardPattern,
                log: this.log
            }
        }
    }
}