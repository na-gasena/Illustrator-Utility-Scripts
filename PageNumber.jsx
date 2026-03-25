// PageNumber.jsx
// Replace selected text objects with sequential numbers.

var doc = app.activeDocument;
if (!doc) {
  alert("ドキュメントが開かれていません。");
} else if (!doc.selection || doc.selection.length === 0) {
  alert("テキストオブジェクトを選択してください。");
} else {
  var sel = doc.selection;
  var count = 1;

  for (var i = 0; i < sel.length; i++) {
    var item = sel[i];
    if (item.typename === "TextFrame") {
      item.contents = String(count);
      count++;
    }
  }

  if (count === 1) {
    alert("選択内にテキストオブジェクトがありません。");
  }
}
