function processOrdersConfig() {
  return {
    email: "ros.g6w@gmail.com",
    firstDataRow: 2, // Skip header row
    loopTimeout: 1000, // Delay between API calls in ms

    ordersSheet: {
      name: "orders",
      col: {
        description: 1, // Column A
        price: 2, // Column B
        card: 7, // Column G
        status: 8, // Column H
        statusUpdatedDate: 11, // Column K
      },
    },

    balanceSheet: {
      name: "balance",
      col: {
        total: 1, // Column A
        date: 2, // Column B
        description: 3, // Column C
      },
    },

    scriptName: null,
    cardValidator: null,
    needsBalanceSheet: null,
    card7423LastTransactionStatusIsOk: null,

    ttnStatus: {
      inProgress: "in progress",
      shipped: "shipped",
      done: "done",
    },
  };
}