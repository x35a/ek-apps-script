function process1048OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "process 1048 Orders test",
    cardValidator: (card) => {
      return typeof card === "string" && !card.includes("7423");
    },
  };
  processOrders(config);
}

function process7423OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "process 7423 Orders test",
    cardValidator: (card) => {
      return typeof card === "string" && card.includes("7423");
    },
    needsBalanceSheet: true,
    card7423LastTransactionStatusIsOk: card7423LastTransactionStatusIsOk,
  };
  processOrders(config);
}

function findLongStorageOrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "Find Long Storage Orders test",
    findLongStorageOrders: true,
  };
  processOrders(config);
}
