function process1048Orders3() {
    let config = getConfig();
    config = { ...config.common, ...config.cardPattern.card1048 };
    processOrders3(config);
}

// function process7423Orders3() {
//     let config = getConfig();
//     config = { ...config.common, ...config.cardPattern.card7423 };
//     processOrders3(config);
// }