function getMediaLinksFromCSVFile() {
  const folderId = '1Mwh5wQIq4qFgcLVUnIhA2ANYgrRlX-86';
  const folder = DriveApp.getFolderById(folderId);

  const files = folder.getFilesByName('export-reviews.csv');
  if (!files.hasNext()) throw new Error('Файл export-reviews.csv не знайдено');
  const file = files.next();

  const csv = file.getBlob().getDataAsString();
  const rows = Utilities.parseCsv(csv);

  const headers = rows[0];
  const mediaIndex = headers.indexOf('media');
  if (mediaIndex === -1) throw new Error('Колонка "media" не знайдена');

  const filenames = rows.slice(1)
  .map(row => row[mediaIndex])
  .filter(Boolean)
  .flatMap(link => link.split(','))
  .map(url => url.trim())
  .filter(Boolean)
  .map(url => url.split('/').pop());

  // console.log(filenames)
  return filenames;
}