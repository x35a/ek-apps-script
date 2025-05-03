function testRegex() {
  const source = {
    table: {
      active: true,
      sheetName: 'modelURL',
      get sheet() {
        return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(this.sheetName)
      },
      get urlCellVal() {
        return this.sheet.getRange(32, 4).getValue(); // replace row number
      },
      get regexCellVal() {
        return this.sheet.getRange(32, 5).getValue(); // replace row number
      }
    },
    gsFile: {
      active: false,
      sourceFunc: vannalux, // replace source func
      get htmlStr() {
        return this.sourceFunc().htmlStr;
      },
      get regexStr() {
        return this.sourceFunc().regexStr;
      }
    }
  } 

  let {htmlStr, regexStr} = ((source) => {
    if ((source.table.active && source.gsFile.active) || (!source.table.active && !source.gsFile.active)) {
      console.log('Both sources are active or disactive - toggle one source.')
      return {htmlStr: undefined, regexStr: undefined}
    }

    if (source.table.active) {
      const response = UrlFetchApp.fetch(source.table.urlCellVal); // , {muteHttpExceptions: true}
      const htmlContent = response.getContentText();
      return {
        htmlStr: htmlContent,
        regexStr: source.table.regexCellVal
      }
    }

    else if (source.gsFile.active) {
      return {
        htmlStr: source.gsFile.htmlStr,
        regexStr: source.gsFile.regexStr
      }
    }
  })(source)

  // htmlStr = htmlStr.replace(/[\n\t]/g, '');
  // console.log(htmlStr, regexStr)

  if (htmlStr && regexStr) console.log(matchPrice(htmlStr, regexStr))
  else return
}