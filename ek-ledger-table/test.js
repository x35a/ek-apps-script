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
    cardValidator: function (card) {
      return typeof card === "string" && !card.includes("7423");
    },
    needsBalanceSheet: false,
    card7423LastTransactionStatusIsOk: () => {
      return true;
    },
  };
  processOrders(config);
}

function process7423OrdersTest() {
  const commonFunctions = functions(); // TODO get rid of functions object
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest"
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest"
    },
    scriptName: "process 7423 Orders test",
    cardValidator: function (card) {
      return typeof card === "string" && card.includes("7423");
    },
    needsBalanceSheet: true,
    card7423LastTransactionStatusIsOk:
      commonFunctions.card7423LastTransactionStatusIsOk,

  };
  processOrders(config);
}
