function process1048Orders3() {
    let config = getConfig();
    config = { ...config.common, ...config.cardPattern.card1048, log: config.log };
    processOrders3(config);
}

// function process7423Orders3() {
//     let config = getConfig();
//     config = { ...config.common, ...config.cardPattern.card7423, log: config.log };
//     processOrders3(config);
// }