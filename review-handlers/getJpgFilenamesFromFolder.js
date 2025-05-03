function getJpgFilenamesFromFolder() {
  const folderId = '1mYGZdJP9qp4_WrRA4VxsmNSQVrKLSDer';
  const folder = DriveApp.getFolderById(folderId);
  const files = folder.getFiles();

  const jpgFilenames = [];

  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();
    if (name.toLowerCase().endsWith('.jpg')) {
      jpgFilenames.push(name.toLowerCase()); // ← тут приводимо до нижнього регістру
    }
  }

  // console.log(jpgFilenames);
  return jpgFilenames;
}
