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

    function alignAllArtboards(gapValue, columns, itemWidth, itemHeight) {
        var list = [];
        for (var i = 0; i < doc.artboards.length; i++) {
            var aRect = doc.artboards[i].artboardRect;
            list.push({
                index: i,
                left: aRect[0],
                top: aRect[1]
            });
        }

        var minLeft = list[0].left;
        var maxTop = list[0].top;
        for (var k = 1; k < list.length; k++) {
            if (list[k].left < minLeft) {
                minLeft = list[k].left;
            }
            if (list[k].top > maxTop) {
                maxTop = list[k].top;
            }
        }

        for (var j = 0; j < list.length; j++) {
            var item = list[j];
            var col = j % columns;
            var row = Math.floor(j / columns);
            var left = minLeft + (itemWidth + gapValue) * col;
            var top = maxTop - (itemHeight + gapValue) * row;
            var newRect = [
                left,
                top,
                left + itemWidth,
                top - itemHeight
            ];
            doc.artboards[item.index].artboardRect = newRect;
            doc.artboards[item.index].name = "Page " + (j + 1) + "/" + list.length;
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

        var startLeft = maxRight + gapValue;
        for (var i = 0; i < n; i++) {
            var left = startLeft + (width + gapValue) * i;
            var newRect = [
                left,
                rect[1],
                left + width,
                rect[3]
            ];
            doc.artboards.add(newRect);
        }

        alignAllArtboards(gapValue, 8, width, rect[1] - rect[3]);
    };

    dlg.show();
})();
