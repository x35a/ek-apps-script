/**
 * Конфігурація для різних типів обробки замовлень
 * Ця структура містить налаштування для кожного типу обробника
 */
const ORDER_PROCESSORS_CONFIG = {
  '7423': {
    scriptName: "process7423Orders",
    needsBalanceSheet: true,
    cardValidator: function(card) {
      return typeof card === 'string' && card.includes('7423');
    },
    shouldLogTTN: true,
    validatePayment: true,
    updateBalanceSheet: true,
    sendEmailAfterProcess: false // Відправка email тільки в певних випадках
  },
  'other': {
    scriptName: "process1048Orders",
    needsBalanceSheet: false,
    cardValidator: function(card) {
      return typeof card === 'string' && !card.includes('7423');
    },
    shouldLogTTN: false,
    validatePayment: false,
    updateBalanceSheet: false,
    sendEmailAfterProcess: true // Завжди відправляти email
  }
};

// TODO log texts move from functions.js to config
// const logs = {
//   logtext1: '',
//   logtext2: () => '',
// } 