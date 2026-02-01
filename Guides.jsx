/**
 * Artboard Guides + Native Trim Marks + Dimension Labels.jsx
 * - Per artboard:
 *   - Finish/Bleed/Safe guides
 *   - Trim marks via Illustrator menu: Object > Create Trim Marks
 *
 * Tested idea:
 *  - executeMenuCommand("TrimMark v25") is used by many versions for Object > Create Trim Marks.
 *  - fallback to executeMenuCommand("Live Trim Marks") on failure.
 */

(function () {
    if (app.documents.length === 0) {
        alert("ドキュメントが開かれていません。");
        return;
    }

    var doc = app.activeDocument;

    // ==========================
    // 設定（ここを調整）
    // ==========================
    var SETTINGS = {
        // --- 3段ガイド ---
        addFinishGuides: true,
        addBleedGuides: true,
        bleedMm: 3,
        addSafeGuides: true,
        safeMm: 3,

        // --- 中心線ガイド（任意）---
        addCenterVertical: true,
        addCenterHorizontal: true,

        // --- トリムマーク（標準機能を実行）---
        addTrimMarks: true,
        // true: トリムマークを「塗り足し外枠」基準で作る / false: 仕上がり（アートボード）基準
        trimOnBleedBox: false,

        // --- レイヤー ---
        guideLayerName: "_GUIDES_",
        trimLayerName: "_TRIMMARKS_",

        // 既存の同名レイヤーを毎回消す
        clearLayersBefore: false
    };
    // ==========================

    function promptNumber(message, defaultValue) {
        var input = prompt(message, String(defaultValue));
        if (input === null) return null;
        var v = parseFloat(input);
        if (!isFinite(v) || v < 0) return NaN;
        return v;
    }

    var bleedInput = promptNumber("塗り足し線（外側のガイド線）を仕上がり線から何mm？", SETTINGS.bleedMm);
    if (bleedInput === null) return;
    if (isNaN(bleedInput)) {
        alert("塗り足し線の値が不正です。0以上の数値で入力してください。");
        return;
    }
    SETTINGS.bleedMm = bleedInput;
    SETTINGS.addBleedGuides = (bleedInput > 0);

    var safeInput = promptNumber("安全線（内側のガイド線）を仕上がり線から何mm？", SETTINGS.safeMm);
    if (safeInput === null) return;
    if (isNaN(safeInput)) {
        alert("安全線の値が不正です。0以上の数値で入力してください。");
        return;
    }
    SETTINGS.safeMm = safeInput;
    SETTINGS.addSafeGuides = (safeInput > 0);

    // mm → pt
    function mmToPt(mm) { return mm * 72 / 25.4; }
    function getOrCreateLayer(name) {
        var lyr;
        try { lyr = doc.layers.getByName(name); }
        catch (e) { lyr = doc.layers.add(); lyr.name = name; }
        lyr.locked = false;
        lyr.visible = true;
        return lyr;
    }

    function clearLayerItems(layer) {
        layer.locked = false;
        for (var i = layer.pageItems.length - 1; i >= 0; i--) {
            try { layer.pageItems[i].remove(); } catch (e) {}
        }
    }

    function addGuideLine(layer, x1, y1, x2, y2) {
        var p = layer.pathItems.add();
        p.setEntirePath([[x1, y1], [x2, y2]]);
        p.stroked = false;
        p.filled = false;
        p.guides = true;
        return p;
    }

    function addGuideRect(layer, L, T, R, B) {
        addGuideLine(layer, L, T, R, T);
        addGuideLine(layer, L, B, R, B);
        addGuideLine(layer, L, T, L, B);
        addGuideLine(layer, R, T, R, B);
    }

    // 仕上がりor塗り足し枠の“矩形オブジェクト”を作って選択 → トリムマーク作成メニュー実行
    function createNativeTrimMarksForBox(trimLayer, L, T, R, B) {
        // 一時矩形（塗り無し・線無しでOK。選択対象として必要）
        var w = (R - L);
        var h = (T - B);
        var rect = trimLayer.pathItems.rectangle(T, L, w, h);
        rect.filled = false;
        rect.stroked = false;

        // その矩形だけ選択
        doc.selection = null;
        rect.selected = true;

        // メニューコマンド実行（環境差があるのでフォールバック）
        var ok = false;
        try {
            app.executeMenuCommand("TrimMark v25"); // Object > Create Trim Marks の実体になっている例
            ok = true;
        } catch (e1) {
            try {
                app.executeMenuCommand("Live Trim Marks"); // コマンド名として出回っている例
                ok = true;
            } catch (e2) {
                ok = false;
            }
        }

        // 生成物を trimLayer に寄せたいので、選択されているもの（トリムマーク＋元矩形）を trimLayer に移動
        // ただし移動はすでにtrimLayer上で作っているので基本不要。環境により別レイヤーに生成される場合の保険。
        try {
            if (doc.selection && doc.selection.length > 0) {
                for (var i = 0; i < doc.selection.length; i++) {
                    try { doc.selection[i].move(trimLayer, ElementPlacement.PLACEATEND); } catch (e3) {}
                }
            }
        } catch (e4) {}

        // 一時矩形は削除（トリムマーク本体は残る）
        try { rect.remove(); } catch (e5) {}

        doc.selection = null;

        return ok;
    }

    // レイヤー準備
    var guideLayer = getOrCreateLayer(SETTINGS.guideLayerName);
    var trimLayer  = getOrCreateLayer(SETTINGS.trimLayerName);
    if (SETTINGS.clearLayersBefore) {
        clearLayerItems(guideLayer);
        clearLayerItems(trimLayer);
    }

    var bleed = mmToPt(SETTINGS.bleedMm);
    var safe  = mmToPt(SETTINGS.safeMm);
    var anyTrimFailed = false;

    // 各アートボード処理
    for (var ai = 0; ai < doc.artboards.length; ai++) {
        doc.artboards.setActiveArtboardIndex(ai);

        var ab = doc.artboards[ai];
        var r = ab.artboardRect; // [L, T, R, B]
        var L = r[0], T = r[1], R = r[2], B = r[3];

        // 仕上がり（アートボード端）
        if (SETTINGS.addFinishGuides) {
            addGuideRect(guideLayer, L, T, R, B);
        }

        // 塗り足し（外側）
        var bL = L, bT = T, bR = R, bB = B;
        if (SETTINGS.addBleedGuides) {
            bL = L - bleed; bT = T + bleed; bR = R + bleed; bB = B - bleed;
            addGuideRect(guideLayer, bL, bT, bR, bB);
        }

        // 安全（内側）
        if (SETTINGS.addSafeGuides) {
            var sL = L + safe, sT = T - safe, sR = R - safe, sB = B + safe;
            if (sL < sR && sB < sT) addGuideRect(guideLayer, sL, sT, sR, sB);
        }

        // 中心線（任意）
        if (SETTINGS.addCenterVertical || SETTINGS.addCenterHorizontal) {
            var cx = (L + R) / 2;
            var cy = (T + B) / 2;
            if (SETTINGS.addCenterVertical) addGuideLine(guideLayer, cx, T, cx, B);
            if (SETTINGS.addCenterHorizontal) addGuideLine(guideLayer, L, cy, R, cy);
        }

        // トリムマーク（標準機能）
        if (SETTINGS.addTrimMarks) {
            var tL = L, tT = T, tR = R, tB = B;
            if (SETTINGS.trimOnBleedBox && SETTINGS.addBleedGuides) {
                tL = bL; tT = bT; tR = bR; tB = bB;
            }
            var ok = createNativeTrimMarksForBox(trimLayer, tL, tT, tR, tB);
            if (!ok) anyTrimFailed = true;
        }

    }

    if (anyTrimFailed) {
        alert("完了（ただし注意）:\n一部環境で「トリムマーク作成」メニュー実行に失敗しました。\n\n対策:\n- Illustratorのバージョンによりメニューコマンド名が違うことがあります。\n- この場合、executeMenuCommand名を環境に合わせて差し替える必要があります。\n\nGUIDES: " + SETTINGS.guideLayerName + "\nTRIM: " + SETTINGS.trimLayerName);
    } else {
        var centerInfo = (SETTINGS.addCenterVertical || SETTINGS.addCenterHorizontal) ? "\n- 中心線ガイド" : "";
        alert("完了：\n- 3段ガイド（仕上がり/塗り足し/安全）" + centerInfo + "\n- トリムマーク（標準機能）\nを各アートボードに作成しました。\n\nGUIDES: " + SETTINGS.guideLayerName + "\nTRIM: " + SETTINGS.trimLayerName);
    }
})();
