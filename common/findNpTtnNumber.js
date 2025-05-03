function findNpTtnNumber(description) {
    const ttnRegex = /\b(20\d{12})\b/;
    const match = description.match(ttnRegex);
    return match ? match[1] : null; // <-- null, якщо не знайдено
  }