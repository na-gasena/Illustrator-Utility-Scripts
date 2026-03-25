// AddPages.jsx
// Duplicate active artboard to the right by a user-specified count.

(function () {
    if (app.documents.length === 0) {
        alert("ドキュメントが開かれていません。");
        return;
    }

    var doc = app.activeDocument;
    var abIdx = doc.artboards.getActiveArtboardIndex();
    var ab = doc.artboards[abIdx];
    var rect = ab.artboardRect; // [left, top, right, bottom]
    var width = rect[2] - rect[0];
    var gap = 0; // set to a positive value if you want spacing
    var maxRight = rect[2];
    for (var r = 0; r < doc.artboards.length; r++) {
        var rRect = doc.artboards[r].artboardRect;
        if (rRect[2] > maxRight) {
            maxRight = rRect[2];
        }
    }

    function layoutArtboards(gapValue, columns, itemWidth, itemHeight, startLeft, startTop, totalCount, existingCount) {
        for (var j = 0; j < totalCount; j++) {
            var col = j % columns;
            var row = Math.floor(j / columns);
            var left = startLeft + (itemWidth + gapValue) * col;
            var top = startTop - (itemHeight + gapValue) * row;
            var newRect = [
                left,
                top,
                left + itemWidth,
                top - itemHeight
            ];
            var abItem = (j < existingCount) ? doc.artboards[j] : doc.artboards.add(newRect);
            if (j < existingCount) {
                abItem.artboardRect = newRect;
            }
            abItem.name = "Page " + (j + 1) + "/" + totalCount;
        }
    }

    function syncLayers(totalCount) {
        var layerCount = doc.layers.length;
        if (layerCount < totalCount) {
            var need = totalCount - layerCount;
            for (var i = 0; i < need; i++) {
                doc.layers.add();
            }
        }
        for (var j = 0; j < totalCount; j++) {
            doc.layers[j].name = "Page " + (j + 1) + "/" + totalCount;
        }
    }

    var dlg = new Window("dialog", "アートボード複製");
    dlg.orientation = "column";
    dlg.alignChildren = "left";

    var row = dlg.add("group");
    row.add("statictext", undefined, "複製する枚数:");
    var input = row.add("edittext", undefined, "1");
    input.characters = 6;

    var rowGap = dlg.add("group");
    rowGap.add("statictext", undefined, "間隔(mm):");
    var gapInput = rowGap.add("edittext", undefined, "20");
    gapInput.characters = 6;

    var btns = dlg.add("group");
    btns.alignment = "right";
    var okBtn = btns.add("button", undefined, "OK");
    btns.add("button", undefined, "キャンセル");

    okBtn.onClick = function () {
        var n = parseInt(input.text, 10);
        if (isNaN(n) || n <= 0) {
            alert("1以上の整数を入力してください。");
            return;
        }
        var gapMm = parseFloat(gapInput.text);
        if (isNaN(gapMm) || gapMm < 0) {
            alert("間隔は0以上の数値を入力してください。");
            return;
        }
        var gapValue = gapMm * 2.83464567; // mm -> pt
        dlg.close(1);

        var existingCount = doc.artboards.length;
        var totalCount = existingCount + n;
        var minLeft = doc.artboards[0].artboardRect[0];
        var maxTop = doc.artboards[0].artboardRect[1];
        for (var i = 1; i < existingCount; i++) {
            var aRect = doc.artboards[i].artboardRect;
            if (aRect[0] < minLeft) {
                minLeft = aRect[0];
            }
            if (aRect[1] > maxTop) {
                maxTop = aRect[1];
            }
        }

        layoutArtboards(gapValue, 8, width, rect[1] - rect[3], minLeft, maxTop, totalCount, existingCount);
        syncLayers(totalCount);
    };

    dlg.show();
})();
