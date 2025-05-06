function getConfig() {
    return {
        common: {
            email: "ros.g6w@gmail.com",
            subject: (scriptName) => `✅ Скрипт ${scriptName} виконано успішно`,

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
        }
    }
}
