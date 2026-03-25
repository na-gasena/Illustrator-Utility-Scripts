// Copy selected objects to each artboard at the same relative position.
(function () {
    if (app.documents.length === 0) {
        alert("ドキュメントが開かれていません。");
        return;
    }

    var doc = app.activeDocument;
    if (!doc.selection || doc.selection.length === 0) {
        alert("オブジェクトを選択してください。");
        return;
    }

    var srcIndex = doc.artboards.getActiveArtboardIndex();
    var srcRect = doc.artboards[srcIndex].artboardRect; // [left, top, right, bottom]

    // Collect relative positions from the source artboard.
    var items = [];
    for (var i = 0; i < doc.selection.length; i++) {
        var it = doc.selection[i];
        var b = it.geometricBounds; // [left, top, right, bottom]
        items.push({
            item: it,
            relX: b[0] - srcRect[0],
            relY: b[1] - srcRect[1]
        });
    }

    function getOrCreateLayerByName(doc, name) {
        try {
            return doc.layers.getByName(name);
        } catch (e) {
            var layer = doc.layers.add();
            layer.name = name;
            return layer;
        }
    }

    // Duplicate to each artboard and move to matching position + layer.
    for (var ab = 0; ab < doc.artboards.length; ab++) {
        if (ab === srcIndex) continue;
        var dstRect = doc.artboards[ab].artboardRect;
        var dstLayer = getOrCreateLayerByName(doc, doc.artboards[ab].name);

        for (var j = 0; j < items.length; j++) {
            var dup = items[j].item.duplicate();
            dup.move(dstLayer, ElementPlacement.PLACEATBEGINNING);
            var db = dup.geometricBounds;
            var targetLeft = dstRect[0] + items[j].relX;
            var targetTop = dstRect[1] + items[j].relY;
            var dx = targetLeft - db[0];
            var dy = targetTop - db[1];
            dup.translate(dx, dy);
        }
    }
})();
