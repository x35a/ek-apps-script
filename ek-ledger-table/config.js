function getConfig() {
  const functionsObj = functions();

  return {
    // TODO how to get rid of common?
    common: {
      email: "ros.g6w@gmail.com",
      getSubjectOnSuccess: (scriptName) => {
        return `✅ Скрипт ${scriptName} виконано успішно`;
      },
      getSubjectOnError: (scriptName) => {
        return `❌ Помилка у скрипті ${scriptName}`;
      },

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

      firstDataRow: 2, // Skip header row
      loopTimeout: 1000, // Delay between API calls in ms
    },

    cardPattern: {
      card7423: {
        card: "7423",
        scriptName: "process 7423 Orders",
        cardValidator: function (card) {
          return typeof card === "string" && card.includes("7423");
        },
        needsBalanceSheet: true,
        card7423LastTransactionStatusIsOk:
          functionsObj.card7423LastTransactionStatusIsOk,
      },
      card1048: {
        card: "1048",
        scriptName: "process 1048 Orders",
        cardValidator: function (card) {
          return typeof card === "string" && !card.includes("7423");
        },
        needsBalanceSheet: false,
        card7423LastTransactionStatusIsOk: () => {
          return true;
        },
      },
    },

    createNew(cardPattern) {
      return {
        ...this.common,
        ...cardPattern,
      };
    },
  };
}
