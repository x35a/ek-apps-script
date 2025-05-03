function findDuplicateReviewContent() {
  const folderId = '1Mwh5wQIq4qFgcLVUnIhA2ANYgrRlX-86';
  const folder = DriveApp.getFolderById(folderId);

  const files = folder.getFilesByName('export-reviews.csv');
  if (!files.hasNext()) throw new Error('Файл export-reviews.csv не знайдено');
  const file = files.next();

  const csv = file.getBlob().getDataAsString();
  const rows = Utilities.parseCsv(csv);

  const headers = rows[0];
  const contentIndex = headers.indexOf('review_content');
  if (contentIndex === -1) throw new Error('Колонка "review_content" не знайдена');

  const reviewMap = {};

  rows.slice(1).forEach((row, i) => {
    const content = row[contentIndex]?.trim();
    if (!content) return;
    const lineNumber = i + 2; // додаємо 2: бо з нуля + заголовок
    if (!reviewMap[content]) {
      reviewMap[content] = [];
    }
    reviewMap[content].push(lineNumber);
  });

  const duplicatesWithLines = Object.entries(reviewMap)
    .filter(([, lines]) => lines.length > 1)
    .map(([text, lines]) => ({
      content: text,
      rows: lines
    }));

  console.log(duplicatesWithLines);
  return duplicatesWithLines;
}
