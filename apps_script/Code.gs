// 把雲端硬碟 LLM_Game/dashboard/ 裡的資料交給網頁。只讀取，不會修改任何檔案。
// ?file=games            所有遊戲名稱（最近更新的在前）
// ?game=game1&file=index 總覽
// ?game=game1&file=3     第 3 天的 K 線與判斷
function doGet(e) {
  var p = (e && e.parameter) || {}, text;
  try {
    var home = dashboard_();
    if (p.file === 'games') {
      text = JSON.stringify(games_(home));
    } else {
      var name = p.file === 'index' ? 'index.json'
        : /^[1-9]\d{0,3}$/.test(p.file || '') ? 'day_' + ('00' + p.file).slice(-Math.max(3, p.file.length)) + '.json' : null;
      if (!name) throw new Error('不認得的檔名');
      var folder = newest_(home.getFoldersByName(p.game || ''));
      if (!folder) throw new Error('找不到遊戲「' + (p.game || '') + '」');
      var file = newest_(folder.getFilesByName(name));
      if (!file) throw new Error('還沒有這份資料：' + name);
      text = file.getBlob().getDataAsString('UTF-8');
    }
  } catch (err) {
    text = JSON.stringify({ error: err.message });
  }
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

function dashboard_() {
  var roots = DriveApp.getRootFolder().getFoldersByName('LLM_Game');
  while (roots.hasNext()) {
    var found = newest_(roots.next().getFoldersByName('dashboard'));
    if (found) return found;
  }
  throw new Error('雲端硬碟裡還沒有 LLM_Game/dashboard，請先用新版筆記本跑遊戲');
}

function games_(home) {
  var it = home.getFolders(), list = [];
  while (it.hasNext()) {
    var f = it.next(), index = newest_(f.getFilesByName('index.json'));
    if (index) list.push({ name: f.getName(), at: index.getLastUpdated().getTime() });
  }
  return list.sort(function (a, b) { return b.at - a.at; }).map(function (x) { return x.name; });
}

// 雲端硬碟允許同名檔案，所以取最新的一份，並略過垃圾桶
function newest_(it) {
  var best = null;
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed() && (!best || f.getLastUpdated() > best.getLastUpdated())) best = f;
  }
  return best;
}

// 第一次使用：在編輯器選這個函式按「執行」，完成授權並確認讀得到資料
function test() {
  Logger.log('找到的遊戲：' + (games_(dashboard_()).join('、') || '（還沒有）'));
}
