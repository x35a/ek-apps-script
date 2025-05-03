function cleanLogPrefix(logText) {
  // Видаляє все до першого ': ' включно на початку кожного рядка (INFO, ERROR, etc.)
  // Додає порожній рядок між повідомленнями
  return logText
    .replace(/^.*?(INFO|ERROR): /gm, '') // Прибирає префікс
    .replace(/\n/g, '\n\n')           // Додає порожній рядок між повідомленнями
    .trim();
} 