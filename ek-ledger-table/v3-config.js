function getConfig() {
    return {
        common: {
            email: "ros.g6w@gmail.com",
            subject: (scriptName) => `✅ Скрипт ${scriptName} виконано успішно`,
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
                needsBalanceSheet: true
            },
            card1048: {
                card: '1048',
                scriptName: 'process1048Orders',
                cardValidator: function (card) {
                    return typeof card === 'string' && !card.includes('7423');
                },
                needsBalanceSheet: false
            }
        },

        log: {
            ttnParams: (ttnNumber, ttnStatus, ttnStatusCode, rowNumber) => `TTN: ${ttnNumber} ${ttnStatus} TTN Status Code: ${ttnStatusCode} Row: ${rowNumber}`,
            sheetNotFound: (sheetName) => `Error: Sheet with name "${sheetName}" not found.`,
            isEmptySheet: (sheetName) => `Sheet: ${sheetName} No data rows to process.`,
            // orderStatusIs: (orderStatus, expectedOrderStatus) => `Order status is not "${expectedOrderStatus}".`,
            descriptionIsNotOk: (rowNumber, description) => `Row: ${rowNumber} Description is empty or not a string.`,
            npTtnNumberNotFound: (rowNumber, description) => `Row: ${rowNumber} No TTN (20...) found in description: "${description}"`,
            statusCodeIsNotOk: (ttnStatusCode, ttnNumber, rowNumber) => `TTN: ${ttnNumber} Row: ${rowNumber} StatusCode null/undefined: ${ttnStatusCode}`,
            orderIsReceived: (ttnStatusCode, ttnStatus, ttnNumber, rowNumber) => `TTN: ${ttnNumber} Row: ${rowNumber} The type of 'ttnStatusCode' is: ${typeof ttnStatusCode} but 'string' is expected`,
            onGetTTNStatusError: (error, rowNumber, ttnNumber) => `Row ${rowNumber}: Error calling getTTNStatus for TTN ${ttnNumber}: ${error}`,
            noOrdersToUpdateFound: (sheetName, email, subject) => `No values in '${sheetName}' needed update.`,
            onSheetUpdateSuccess: (sheetName) => `Successfully updated statuses and dates in '${sheetName}'.`,
            onSheetUpdateError: (error, sheetName) => `Error writing values to '${sheetName}': ${error}`,
            onScriptError: (error, scriptName, subject) => `❌ Загальна помилка: ${error}`,
            paymentAmountIsOk: (ttnAmount, sheetPriceValue) => `Можлива помилка в сумі оплати: значення не збігаються (ttnAmount: "${originalAmount}", sheetPriceValue: "${originalPriceValue}")`,
        }
    }
}
