function compareImageFilenames() {
  const mediaFilenames = getMediaLinksFromCSVFile();
  const actualFilenames = getJpgFilenamesFromFolder();

  // Мапи: нормалізоване ім'я → оригінали
  const mediaMap = new Map();
  const folderMap = new Map();

  mediaFilenames.forEach(name => {
    const norm = normalizeFilename(name);
    if (!mediaMap.has(norm)) mediaMap.set(norm, []);
    mediaMap.get(norm).push(name);
  });

  actualFilenames.forEach(name => {
    const norm = normalizeFilename(name);
    if (!folderMap.has(norm)) folderMap.set(norm, []);
    folderMap.get(norm).push(name);
  });

  // CSV → папка
  for (const [norm, mediaVariants] of mediaMap) {
    if (!folderMap.has(norm)) {
      mediaVariants.forEach(name => {
        console.log(`⚠️ Файл "${name}" є в CSV, але його немає у папці (нормалізоване: "${norm}")`);
      });
    }
  }

  // Папка → CSV
  for (const [norm, folderVariants] of folderMap) {
    if (!mediaMap.has(norm)) {
      folderVariants.forEach(name => {
        console.log(`⚠️ Файл "${name}" є у папці, але його немає в CSV (нормалізоване: "${norm}")`);
      });
    }
  }

  // Виводимо еквівалентні назви, якщо хочеш бачити "пари"
  for (const [norm, mediaVariants] of mediaMap) {
    if (folderMap.has(norm)) {
      const folderVariants = folderMap.get(norm);
      if (
        mediaVariants.length > 1 ||
        folderVariants.length > 1 ||
        mediaVariants[0] !== folderVariants[0]
      ) {
        console.log(`✔️ Знайдено відповідність для "${norm}":`);
        console.log(`   CSV:    ${mediaVariants.join(', ')}`);
        console.log(`   Папка:  ${folderVariants.join(', ')}`);
      }
    }
  }
}

function normalizeFilename(name) {
  return name
    .replace(/-scaled(-\d+)?(?=\.jpg$)/i, '') // видаляє "-scaled" або "-scaled-1"
    .toLowerCase()
    .trim();
}
