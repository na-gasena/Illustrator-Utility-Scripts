(function () {
    if (app.documents.length === 0) {
        alert("ドキュメントが開かれていません。");
        return;
    }

    var doc = app.activeDocument;
    var total = doc.artboards.length;

    for (var i = 0; i < total; i++) {
        doc.artboards[i].name = "Page " + (i + 1) + "/" + total;
    }

    alert("アートボード名を更新しました。");
})();
