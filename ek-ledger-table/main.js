function process1048Orders() {
    let config = getConfig();
    config = { ...config.common, ...config.cardPattern.card1048, log: config.log }; // TODO createConfig(config().cardPattern.card1048)
    processOrders(config);
}

function process7423Orders() {
    let config = getConfig();
    config = { ...config.common, ...config.cardPattern.card7423, log: config.log };
    processOrders(config);
}