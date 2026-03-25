/**
 * ============================================================
 *  グラフィック印刷 入稿プリフライトチェック v1.0
 *  対応: B1 / B2 / B3 / B4 / B5（拡張可能）
 *  Illustrator ExtendScript (.jsx)
 * ============================================================
 *
 *  使い方:
 *    1. Illustrator でチェックしたいファイルを開く
 *    2. ファイル > スクリプト > その他のスクリプト… からこのファイルを実行
 *    3. ダイアログで用紙サイズを選択（自動検出も可能）
 *    4. チェック結果がレポートとして表示される
 */

// ============================================================
//  設定 (CONFIG)
// ============================================================
var CONFIG = {

    // --- 用紙サイズ定義 (mm) --- 追加時はここに足すだけ ---
    paperSizes: {
        "B1": { width: 728, height: 1030 },
        "B2": { width: 515, height: 728  },
        "B3": { width: 364, height: 515  },
        "B4": { width: 257, height: 364  },
        "B5": { width: 182, height: 257  }
        // 必要に応じて A 系列なども追加可能
        // "A1": { width: 594, height: 841 },
        // "A2": { width: 420, height: 594 },
    },

    // --- 塗り足し (mm) ---
    bleed: 3,

    // --- 許容誤差 (mm) ---
    sizeTolerance: 0.5,

    // --- 画像解像度しきい値 (ppi) ---
    minResolution: 300,

    // --- ヘアライン判定しきい値 (pt) ---
    hairlineThreshold: 0.3,

    // --- ラスタライズ効果設定の最低値 (ppi) ---
    minRasterEffect: 300
};


// ============================================================
//  ユーティリティ
// ============================================================

/** ポイント → mm 変換 */
function ptToMM(pt) {
    return pt * 25.4 / 72;
}

/** mm → ポイント変換 */
function mmToPt(mm) {
    return mm * 72 / 25.4;
}

/** 数値を小数第2位で丸める */
function round2(n) {
    return Math.round(n * 100) / 100;
}

/** 2つの寸法が一致するか（向き無視・許容誤差あり） */
function sizeMatches(w1, h1, w2, h2, tol) {
    return (Math.abs(w1 - w2) <= tol && Math.abs(h1 - h2) <= tol) ||
           (Math.abs(w1 - h2) <= tol && Math.abs(h1 - w2) <= tol);
}


// ============================================================
//  レポートクラス
// ============================================================

/**
 * チェック結果を蓄積しレポートを生成するクラス
 * severity: "OK" | "WARN" | "ERROR"
 */
function Report() {
    this.items = [];
}

Report.prototype.add = function (category, severity, message) {
    this.items.push({
        category: category,
        severity: severity,
        message: message
    });
};

Report.prototype.ok = function (category, message) {
    this.add(category, "OK", message);
};

Report.prototype.warn = function (category, message) {
    this.add(category, "WARN", message);
};

Report.prototype.error = function (category, message) {
    this.add(category, "ERROR", message);
};

Report.prototype.summary = function () {
    var errors = 0, warns = 0, oks = 0;
    for (var i = 0; i < this.items.length; i++) {
        switch (this.items[i].severity) {
            case "ERROR": errors++; break;
            case "WARN":  warns++;  break;
            default:      oks++;    break;
        }
    }
    return { errors: errors, warns: warns, oks: oks };
};

Report.prototype.toString = function () {
    var ICONS = { "OK": "\u2705", "WARN": "\u26A0\uFE0F", "ERROR": "\u274C" };
    var lines = [];
    lines.push("========================================");
    lines.push("  \u5165\u7A3F\u30D7\u30EA\u30D5\u30E9\u30A4\u30C8\u30C1\u30A7\u30C3\u30AF\u7D50\u679C");
    lines.push("========================================\n");

    for (var i = 0; i < this.items.length; i++) {
        var it = this.items[i];
        var icon = ICONS[it.severity] || "  ";
        lines.push(icon + " [" + it.category + "] " + it.message);
    }

    var s = this.summary();
    lines.push("\n----------------------------------------");
    lines.push("\u5408\u8A08: ERROR " + s.errors + " / WARN " + s.warns + " / OK " + s.oks);
    if (s.errors === 0 && s.warns === 0) {
        lines.push("\u2728 \u3059\u3079\u3066\u306E\u30C1\u30A7\u30C3\u30AF\u3092\u30D1\u30B9\u3057\u307E\u3057\u305F\uFF01");
    } else if (s.errors === 0) {
        lines.push("\u26A0\uFE0F \u8B66\u544A\u304C\u3042\u308A\u307E\u3059\u3002\u5165\u7A3F\u524D\u306B\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002");
    } else {
        lines.push("\u274C \u30A8\u30E9\u30FC\u304C\u3042\u308A\u307E\u3059\u3002\u4FEE\u6B63\u5F8C\u306B\u518D\u30C1\u30A7\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }

    return lines.join("\n");
};


// ============================================================
//  チェック関数群
// ============================================================

// ---------- ドキュメント基本設定 ----------

function checkArtboardSize(doc, targetSize, report) {
    var ab = doc.artboards[0];
    var rect = ab.artboardRect; // [left, top, right, bottom]
    var wMM = round2(ptToMM(rect[2] - rect[0]));
    var hMM = round2(ptToMM(rect[1] - rect[3])); // top > bottom

    if (sizeMatches(wMM, hMM, targetSize.width, targetSize.height, CONFIG.sizeTolerance)) {
        report.ok("\u30B5\u30A4\u30BA", "\u30A2\u30FC\u30C8\u30DC\u30FC\u30C9: " + wMM + " x " + hMM + " mm \u2192 OK");
    } else {
        report.error("\u30B5\u30A4\u30BA",
            "\u30A2\u30FC\u30C8\u30DC\u30FC\u30C9: " + wMM + " x " + hMM + " mm" +
            "\uFF08\u671F\u5F85\u5024: " + targetSize.width + " x " + targetSize.height + " mm\uFF09");
    }
}

function checkColorMode(doc, report) {
    if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
        report.ok("\u30AB\u30E9\u30FC", "\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u30AB\u30E9\u30FC\u30E2\u30FC\u30C9: CMYK");
    } else {
        report.error("\u30AB\u30E9\u30FC", "\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u30AB\u30E9\u30FC\u30E2\u30FC\u30C9\u304C RGB \u3067\u3059\u3002CMYK \u306B\u5909\u66F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
}

function checkRasterEffects(doc, report) {
    // rasterResolution: 72 | 150 | 300
    var res = doc.rasterEffectSettings.resolution;
    if (res >= CONFIG.minRasterEffect) {
        report.ok("\u30E9\u30B9\u30BF\u30E9\u30A4\u30BA", "\u30E9\u30B9\u30BF\u30E9\u30A4\u30BA\u52B9\u679C\u8A2D\u5B9A: " + res + " ppi");
    } else {
        report.error("\u30E9\u30B9\u30BF\u30E9\u30A4\u30BA",
            "\u30E9\u30B9\u30BF\u30E9\u30A4\u30BA\u52B9\u679C\u8A2D\u5B9A\u304C " + res + " ppi \u3067\u3059\u3002" +
            CONFIG.minRasterEffect + " ppi \u4EE5\u4E0A\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
}

function checkBleed(doc, report) {
    // Illustrator の ExtendScript では bleeds の取得が制限されるため
    // ドキュメント設定の情報として注意喚起のみ行う
    report.warn("\u5857\u308A\u8DB3\u3057",
        "\u5857\u308A\u8DB3\u3057\u304C\u4E0A\u4E0B\u5DE6\u53F3 " + CONFIG.bleed + "mm \u8A2D\u5B9A\u3055\u308C\u3066\u3044\u308B\u304B\u3001\u624B\u52D5\u3067\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002");
}


// ---------- フォント関連 ----------

function checkFonts(doc, report) {
    var textFrames = doc.textFrames;
    if (textFrames.length === 0) {
        report.ok("\u30D5\u30A9\u30F3\u30C8", "\u30C6\u30AD\u30B9\u30C8\u30D5\u30EC\u30FC\u30E0\u306A\u3057\uFF08\u5168\u30A2\u30A6\u30C8\u30E9\u30A4\u30F3\u6E08\u307F\uFF09");
        return;
    }

    var unoutlined = [];
    for (var i = 0; i < textFrames.length; i++) {
        var tf = textFrames[i];
        // kind が POINTTEXT / AREATEXT ならテキストが残っている
        if (tf.textRange.length > 0) {
            var name = tf.contents.substring(0, 30);
            if (tf.contents.length > 30) name += "...";
            unoutlined.push(name);
        }
    }

    if (unoutlined.length > 0) {
        report.error("\u30D5\u30A9\u30F3\u30C8",
            "\u30A2\u30A6\u30C8\u30E9\u30A4\u30F3\u5316\u3055\u308C\u3066\u3044\u306A\u3044\u30C6\u30AD\u30B9\u30C8\u304C " + unoutlined.length + " \u500B\u3042\u308A\u307E\u3059\u3002\n" +
            "    \u4F8B: " + unoutlined.slice(0, 3).join(" / "));
    } else {
        report.ok("\u30D5\u30A9\u30F3\u30C8", "\u3059\u3079\u3066\u30A2\u30A6\u30C8\u30E9\u30A4\u30F3\u5316\u6E08\u307F");
    }
}

function checkStrayPoints(doc, report) {
    var count = 0;
    for (var i = 0; i < doc.pathItems.length; i++) {
        var pi = doc.pathItems[i];
        if (pi.pathPoints.length === 1 && !pi.closed &&
            pi.strokeWidth === 0 && pi.filled === false) {
            count++;
        }
        // 空のテキストフレームも孤立点扱い
    }
    // テキストフレームの空チェック
    for (var j = 0; j < doc.textFrames.length; j++) {
        if (doc.textFrames[j].contents === "") {
            count++;
        }
    }

    if (count > 0) {
        report.warn("\u5B64\u7ACB\u70B9", "\u5B64\u7ACB\u70B9\u307E\u305F\u306F\u7A7A\u30C6\u30AD\u30B9\u30C8\u304C " + count + " \u500B\u898B\u3064\u304B\u308A\u307E\u3057\u305F\u3002\u524A\u9664\u3092\u63A8\u5968\u3057\u307E\u3059\u3002");
    } else {
        report.ok("\u5B64\u7ACB\u70B9", "\u5B64\u7ACB\u70B9\u30FB\u7A7A\u30C6\u30AD\u30B9\u30C8\u306A\u3057");
    }
}


// ---------- カラー関連 ----------

/** レジストレーションカラーかどうか（日英両対応） */
function isRegistrationColor(name) {
    return name === "[Registration]" || name === "[\u30EC\u30B8\u30B9\u30C8\u30EC\u30FC\u30B7\u30E7\u30F3]";
}

function checkSpotColors(doc, report) {
    var spots = [];
    for (var i = 0; i < doc.spots.length; i++) {
        var sp = doc.spots[i];
        if (!isRegistrationColor(sp.name)) {
            spots.push(sp.name);
        }
    }

    if (spots.length > 0) {
        report.warn("\u7279\u8272",
            "\u7279\u8272\u304C " + spots.length + " \u8272\u767B\u9332\u3055\u308C\u3066\u3044\u307E\u3059: " +
            spots.slice(0, 5).join(", ") +
            (spots.length > 5 ? " \u4ED6" : ""));
    } else {
        report.ok("\u7279\u8272", "\u7279\u8272\u306A\u3057");
    }
}

/**
 * すべての pageItems を再帰的に走査して、
 * オーバープリント・RGB・ヘアラインを一括チェックする
 */
function walkItems(doc, report) {
    var rgbCount = 0;
    var overprintWhiteCount = 0;
    var overprintCount = 0;
    var hairlineCount = 0;
    var transparencyCount = 0;
    var spotColorUsages = []; // { colorName, layerName, itemDesc, position }

    function isRGBColor(color) {
        return color.typename === "RGBColor";
    }

    /** SpotColor かつレジストレーション以外なら色名を返す。違えば null */
    function getSpotColorName(color) {
        if (!color) return null;
        if (color.typename === "SpotColor") {
            var name = color.spot.name;
            if (!isRegistrationColor(name)) return name;
        }
        return null;
    }

    /** オブジェクトの位置情報を文字列化 */
    function describeItem(item, layerName) {
        var desc = "";
        try {
            var bounds = item.geometricBounds; // [left, top, right, bottom]
            var x = round2(ptToMM(bounds[0]));
            var y = round2(ptToMM(bounds[1]));
            desc = "x:" + x + " y:" + y + " mm";
        } catch (e) {
            desc = "(位置不明)";
        }
        if (item.name && item.name !== "") {
            desc = "\"" + item.name + "\" " + desc;
        }
        return "\u30EC\u30A4\u30E4\u30FC[" + layerName + "] " + desc;
    }

    function isWhite(color) {
        if (color.typename === "CMYKColor") {
            return color.cyan === 0 && color.magenta === 0 &&
                   color.yellow === 0 && color.black === 0;
        }
        if (color.typename === "RGBColor") {
            return color.red === 255 && color.green === 255 && color.blue === 255;
        }
        if (color.typename === "GrayColor") {
            return color.gray === 0;
        }
        return false;
    }

    function checkItem(item, layerName) {
        // 非表示・ロック中でもチェック対象にする
        try {
            // --- パスアイテムのチェック ---
            if (item.typename === "PathItem" || item.typename === "CompoundPathItem") {
                var pi = item;
                if (item.typename === "CompoundPathItem" && item.pathItems.length > 0) {
                    pi = item.pathItems[0];
                }

                // RGB チェック
                if (pi.filled && pi.fillColor && isRGBColor(pi.fillColor)) rgbCount++;
                if (pi.stroked && pi.strokeColor && isRGBColor(pi.strokeColor)) rgbCount++;

                // 特色使用チェック
                var fillSpot = pi.filled ? getSpotColorName(pi.fillColor) : null;
                var strokeSpot = pi.stroked ? getSpotColorName(pi.strokeColor) : null;
                if (fillSpot) {
                    spotColorUsages.push({
                        colorName: fillSpot,
                        where: "\u5857\u308A",
                        desc: describeItem(item, layerName)
                    });
                }
                if (strokeSpot) {
                    spotColorUsages.push({
                        colorName: strokeSpot,
                        where: "\u7DDA",
                        desc: describeItem(item, layerName)
                    });
                }

                // オーバープリントチェック
                if (pi.fillOverprint) {
                    overprintCount++;
                    if (pi.filled && pi.fillColor && isWhite(pi.fillColor)) {
                        overprintWhiteCount++;
                    }
                }
                if (pi.strokeOverprint) {
                    overprintCount++;
                    if (pi.stroked && pi.strokeColor && isWhite(pi.strokeColor)) {
                        overprintWhiteCount++;
                    }
                }

                // ヘアラインチェック
                if (pi.stroked && pi.strokeWidth > 0 && pi.strokeWidth < CONFIG.hairlineThreshold) {
                    hairlineCount++;
                }
            }

            // --- 透明効果チェック ---
            if (item.opacity !== undefined && item.opacity < 100) {
                transparencyCount++;
            }

        } catch (e) {
            // アクセスできないオブジェクトはスキップ
        }

        // 再帰: グループ内を走査
        if (item.typename === "GroupItem") {
            for (var i = 0; i < item.pageItems.length; i++) {
                checkItem(item.pageItems[i], layerName);
            }
        }
    }

    // 全レイヤー・全アイテムを走査
    for (var li = 0; li < doc.layers.length; li++) {
        var layer = doc.layers[li];
        for (var pi = 0; pi < layer.pageItems.length; pi++) {
            checkItem(layer.pageItems[pi], layer.name);
        }
    }

    // --- 結果をレポートに追加 ---

    // RGB
    if (rgbCount > 0) {
        report.error("RGB", "RGB \u30AB\u30E9\u30FC\u306E\u30AA\u30D6\u30B8\u30A7\u30AF\u30C8\u304C " + rgbCount + " \u500B\u3042\u308A\u307E\u3059\u3002CMYK \u306B\u5909\u63DB\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    } else {
        report.ok("RGB", "RGB \u30AA\u30D6\u30B8\u30A7\u30AF\u30C8\u306A\u3057");
    }

    // 白のオーバープリント
    if (overprintWhiteCount > 0) {
        report.error("\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8",
            "\u767D\u306E\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8\u304C " + overprintWhiteCount +
            " \u500B\u691C\u51FA\u3055\u308C\u307E\u3057\u305F\u3002\u5370\u5237\u6642\u306B\u767D\u304C\u6D88\u3048\u308B\u539F\u56E0\u306B\u306A\u308A\u307E\u3059\u3002");
    } else if (overprintCount > 0) {
        report.warn("\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8",
            "\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8\u304C " + overprintCount + " \u7B87\u6240\u306B\u8A2D\u5B9A\u3055\u308C\u3066\u3044\u307E\u3059\u3002\u610F\u56F3\u7684\u304B\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002");
    } else {
        report.ok("\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8", "\u30AA\u30FC\u30D0\u30FC\u30D7\u30EA\u30F3\u30C8\u8A2D\u5B9A\u306A\u3057");
    }

    // ヘアライン
    if (hairlineCount > 0) {
        report.warn("\u30D8\u30A2\u30E9\u30A4\u30F3",
            CONFIG.hairlineThreshold + "pt \u672A\u6E80\u306E\u7D30\u7DDA\u304C " + hairlineCount +
            " \u500B\u3042\u308A\u307E\u3059\u3002\u5370\u5237\u3067\u6D88\u3048\u308B\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002");
    } else {
        report.ok("\u30D8\u30A2\u30E9\u30A4\u30F3", CONFIG.hairlineThreshold + "pt \u672A\u6E80\u306E\u7D30\u7DDA\u306A\u3057");
    }

    // 透明効果
    if (transparencyCount > 0) {
        report.warn("\u900F\u660E\u52B9\u679C",
            "\u900F\u660E\u52B9\u679C\u4F7F\u7528\u30AA\u30D6\u30B8\u30A7\u30AF\u30C8\u304C " + transparencyCount +
            " \u500B\u3042\u308A\u307E\u3059\u3002\u900F\u660E\u306E\u5206\u5272\u7D71\u5408\u306B\u3054\u6CE8\u610F\u304F\u3060\u3055\u3044\u3002");
    } else {
        report.ok("\u900F\u660E\u52B9\u679C", "\u900F\u660E\u52B9\u679C\u306A\u3057");
    }

    // 特色使用箇所の詳細
    if (spotColorUsages.length > 0) {
        // 色名ごとにグループ化
        var byColor = {};
        for (var si = 0; si < spotColorUsages.length; si++) {
            var su = spotColorUsages[si];
            if (!byColor[su.colorName]) byColor[su.colorName] = [];
            byColor[su.colorName].push(su.where + " | " + su.desc);
        }
        for (var cname in byColor) {
            if (byColor.hasOwnProperty(cname)) {
                var usages = byColor[cname];
                var detail = "\u7279\u8272\u300C" + cname + "\u300D\u304C " + usages.length + " \u7B87\u6240\u3067\u4F7F\u7528:";
                // 最大5件まで詳細表示
                var showCount = Math.min(usages.length, 5);
                for (var ui = 0; ui < showCount; ui++) {
                    detail += "\n    " + (ui + 1) + ". " + usages[ui];
                }
                if (usages.length > 5) {
                    detail += "\n    ... \u4ED6 " + (usages.length - 5) + " \u4EF6";
                }
                report.warn("\u7279\u8272\u4F7F\u7528\u7B87\u6240", detail);
            }
        }
    }
}


// ---------- 画像関連 ----------

function checkLinkedImages(doc, report) {
    var placed = doc.placedItems;
    if (placed.length === 0 && doc.rasterItems.length === 0) {
        report.ok("\u753B\u50CF", "\u914D\u7F6E\u753B\u50CF\u306A\u3057");
        return;
    }

    var missingLinks = [];
    var lowRes = [];
    var rgbImages = [];
    var linkedCount = 0;
    var embeddedCount = doc.rasterItems.length;

    for (var i = 0; i < placed.length; i++) {
        var pi = placed[i];
        linkedCount++;

        // リンク切れチェック
        try {
            var f = pi.file;
            if (!f || !f.exists) {
                missingLinks.push(pi.name || ("PlacedItem " + i));
            }
        } catch (e) {
            missingLinks.push(pi.name || ("PlacedItem " + i));
        }

        // 解像度チェック（実寸 ppi を推定）
        try {
            if (pi.matrix) {
                // 原画像の幅 (px) と表示幅 (pt) から ppi を推定
                var bounds = pi.geometricBounds;
                var displayWidthPt = bounds[2] - bounds[0];
                var displayHeightPt = bounds[1] - bounds[3];

                // BoundingBox からの概算
                if (pi.file && pi.file.exists) {
                    // placedItem には直接 resolution プロパティがないため
                    // スケーリングで概算
                    var scaleX = Math.abs(pi.matrix.mValueA);
                    var scaleY = Math.abs(pi.matrix.mValueD);
                    var avgScale = (scaleX + scaleY) / 2;
                    // スケールが1より大きい場合、拡大されている = 実効解像度が下がる
                    if (avgScale > 0 && (300 / avgScale) < CONFIG.minResolution) {
                        lowRes.push((pi.file ? pi.file.name : "unknown") +
                            " (\u63A8\u5B9A " + round2(300 / avgScale) + " ppi)");
                    }
                }
            }
        } catch (e) {
            // 解像度推定に失敗した場合はスキップ
        }
    }

    // リンク切れ
    if (missingLinks.length > 0) {
        report.error("\u30EA\u30F3\u30AF",
            "\u30EA\u30F3\u30AF\u5207\u308C\u304C " + missingLinks.length + " \u4EF6\u3042\u308A\u307E\u3059: " +
            missingLinks.slice(0, 3).join(", ") +
            (missingLinks.length > 3 ? " \u4ED6" : ""));
    } else if (linkedCount > 0) {
        report.ok("\u30EA\u30F3\u30AF", "\u30EA\u30F3\u30AF\u753B\u50CF " + linkedCount + " \u4EF6 \u2014 \u3059\u3079\u3066\u6709\u52B9");
    }

    // 解像度
    if (lowRes.length > 0) {
        report.warn("\u89E3\u50CF\u5EA6",
            CONFIG.minResolution + "ppi \u672A\u6E80\u306E\u53EF\u80FD\u6027\u304C\u3042\u308B\u753B\u50CF: " +
            lowRes.slice(0, 3).join(", ") +
            (lowRes.length > 3 ? " \u4ED6" : ""));
    } else if (linkedCount > 0) {
        report.ok("\u89E3\u50CF\u5EA6", "\u30EA\u30F3\u30AF\u753B\u50CF\u306E\u89E3\u50CF\u5EA6\u306B\u554F\u984C\u306A\u3057\uFF08\u63A8\u5B9A\uFF09");
    }

    // 埋め込みステータス
    if (embeddedCount > 0) {
        report.warn("\u57CB\u3081\u8FBC\u307F",
            "\u57CB\u3081\u8FBC\u307F\u753B\u50CF\u304C " + embeddedCount + " \u4EF6\u3042\u308A\u307E\u3059\u3002\u5165\u7A3F\u5148\u306E\u6307\u5B9A\u3092\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002");
    }
}


// ---------- レイヤー・オブジェクト関連 ----------

function checkHiddenAndLocked(doc, report) {
    var hiddenLayers = [];
    var lockedLayers = [];

    for (var i = 0; i < doc.layers.length; i++) {
        var layer = doc.layers[i];
        if (!layer.visible) hiddenLayers.push(layer.name);
        if (layer.locked)   lockedLayers.push(layer.name);
    }

    if (hiddenLayers.length > 0) {
        report.warn("\u975E\u8868\u793A",
            "\u975E\u8868\u793A\u30EC\u30A4\u30E4\u30FC\u304C " + hiddenLayers.length + " \u500B\u3042\u308A\u307E\u3059: " +
            hiddenLayers.slice(0, 5).join(", ") +
            "\n    \u5165\u7A3F\u524D\u306B\u524A\u9664\u307E\u305F\u306F\u8868\u793A\u3092\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002");
    } else {
        report.ok("\u975E\u8868\u793A", "\u975E\u8868\u793A\u30EC\u30A4\u30E4\u30FC\u306A\u3057");
    }

    if (lockedLayers.length > 0) {
        report.warn("\u30ED\u30C3\u30AF",
            "\u30ED\u30C3\u30AF\u3055\u308C\u305F\u30EC\u30A4\u30E4\u30FC\u304C " + lockedLayers.length + " \u500B\u3042\u308A\u307E\u3059: " +
            lockedLayers.slice(0, 5).join(", "));
    }
}


// ============================================================
//  メイン実行
// ============================================================

function main() {
    // --- ドキュメントチェック ---
    if (app.documents.length === 0) {
        alert("\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u304C\u958B\u304B\u308C\u3066\u3044\u307E\u305B\u3093\u3002\n\u30C1\u30A7\u30C3\u30AF\u3057\u305F\u3044\u30D5\u30A1\u30A4\u30EB\u3092\u958B\u3044\u3066\u304B\u3089\u5B9F\u884C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        return;
    }

    var doc = app.activeDocument;

    // --- 用紙サイズ選択ダイアログ ---
    var sizeNames = [];
    for (var key in CONFIG.paperSizes) {
        if (CONFIG.paperSizes.hasOwnProperty(key)) {
            var s = CONFIG.paperSizes[key];
            sizeNames.push(key + " (" + s.width + " x " + s.height + " mm)");
        }
    }

    // 自動検出を試みる
    var ab = doc.artboards[0];
    var abRect = ab.artboardRect;
    var abW = round2(ptToMM(abRect[2] - abRect[0]));
    var abH = round2(ptToMM(abRect[1] - abRect[3]));
    var autoDetected = "";
    var autoIndex = 0;
    var idx = 0;
    for (var key in CONFIG.paperSizes) {
        if (CONFIG.paperSizes.hasOwnProperty(key)) {
            var s = CONFIG.paperSizes[key];
            if (sizeMatches(abW, abH, s.width, s.height, CONFIG.sizeTolerance * 5)) {
                autoDetected = key;
                autoIndex = idx;
                break;
            }
            idx++;
        }
    }

    // ダイアログ構築
    var dlg = new Window("dialog", "\u5165\u7A3F\u30D7\u30EA\u30D5\u30E9\u30A4\u30C8\u30C1\u30A7\u30C3\u30AF");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];

    dlg.add("statictext", undefined,
        "\u30C1\u30A7\u30C3\u30AF\u5BFE\u8C61: " + doc.name);
    dlg.add("statictext", undefined,
        "\u73FE\u5728\u306E\u30A2\u30FC\u30C8\u30DC\u30FC\u30C9: " + abW + " x " + abH + " mm");

    dlg.add("statictext", undefined, "\u7528\u7D19\u30B5\u30A4\u30BA\u3092\u9078\u629E:");
    var sizeDropdown = dlg.add("dropdownlist", undefined, sizeNames);
    sizeDropdown.selection = autoIndex;

    if (autoDetected) {
        dlg.add("statictext", undefined,
            "\u2192 " + autoDetected + " \u3068\u3057\u3066\u81EA\u52D5\u691C\u51FA\u3057\u307E\u3057\u305F");
    }

    var btnGroup = dlg.add("group");
    btnGroup.add("button", undefined, "\u30C1\u30A7\u30C3\u30AF\u5B9F\u884C", { name: "ok" });
    btnGroup.add("button", undefined, "\u30AD\u30E3\u30F3\u30BB\u30EB", { name: "cancel" });

    if (dlg.show() !== 1) return; // キャンセル

    // 選択されたサイズを取得
    var selectedIndex = sizeDropdown.selection.index;
    var selectedKey = "";
    var ci = 0;
    for (var key in CONFIG.paperSizes) {
        if (CONFIG.paperSizes.hasOwnProperty(key)) {
            if (ci === selectedIndex) {
                selectedKey = key;
                break;
            }
            ci++;
        }
    }
    var targetSize = CONFIG.paperSizes[selectedKey];

    // --- チェック実行 ---
    var report = new Report();

    report.add("\u60C5\u5831", "OK",
        "\u5BFE\u8C61\u30D5\u30A1\u30A4\u30EB: " + doc.name + "  |  \u7528\u7D19: " + selectedKey);

    checkArtboardSize(doc, targetSize, report);
    checkColorMode(doc, report);
    checkRasterEffects(doc, report);
    checkBleed(doc, report);
    checkFonts(doc, report);
    checkStrayPoints(doc, report);
    checkSpotColors(doc, report);
    walkItems(doc, report);          // RGB, OP, ヘアライン, 透明を一括走査
    checkLinkedImages(doc, report);
    checkHiddenAndLocked(doc, report);

    // --- レポート表示 ---
    var resultText = report.toString();

    // リンク画像数を取得（埋め込みボタン表示判定用）
    var linkedImageCount = doc.placedItems.length;

    // 大きめのテキストウィンドウで表示
    var resultDlg = new Window("dialog", "\u30D7\u30EA\u30D5\u30E9\u30A4\u30C8\u30C1\u30A7\u30C3\u30AF\u7D50\u679C");
    resultDlg.orientation = "column";
    resultDlg.alignChildren = ["fill", "fill"];

    var resultBox = resultDlg.add("edittext", undefined, resultText,
        { multiline: true, readonly: true, scrollable: true });
    resultBox.preferredSize = [520, 480];
    resultBox.graphics.font = ScriptUI.newFont("monospace", 0, 12);

    var resultBtnGroup = resultDlg.add("group");
    resultBtnGroup.alignment = ["center", "bottom"];

    // テキストファイルに保存ボタン
    var saveBtn = resultBtnGroup.add("button", undefined, "\u30C6\u30AD\u30B9\u30C8\u4FDD\u5B58");
    saveBtn.onClick = function () {
        var savePath = File.saveDialog("\u30EC\u30DD\u30FC\u30C8\u3092\u4FDD\u5B58", "Text:*.txt");
        if (savePath) {
            var f = new File(savePath);
            f.encoding = "UTF-8";
            f.open("w");
            f.write(resultText);
            f.close();
            alert("\u4FDD\u5B58\u3057\u307E\u3057\u305F: " + savePath.fsName);
        }
    };

    // リンク画像の埋め込みボタン（リンク画像がある場合のみ表示）
    if (linkedImageCount > 0) {
        var embedBtn = resultBtnGroup.add("button", undefined,
            "\u30EA\u30F3\u30AF\u753B\u50CF\u3092\u57CB\u3081\u8FBC\u307F (" + linkedImageCount + "\u4EF6)");
        embedBtn.onClick = function () {
            embedAllLinks(doc, resultBox);
        };
    }

    resultBtnGroup.add("button", undefined, "\u9589\u3058\u308B", { name: "ok" });
    resultDlg.show();
}


/**
 * すべてのリンク画像を埋め込む
 * placedItems は embed() 実行時にコレクションから消えるため逆順で処理する
 */
function embedAllLinks(doc, resultBox) {
    var placed = doc.placedItems;
    var total = placed.length;

    if (total === 0) {
        alert("\u57CB\u3081\u8FBC\u307F\u5BFE\u8C61\u306E\u30EA\u30F3\u30AF\u753B\u50CF\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
        return;
    }

    // 確認ダイアログ
    var doEmbed = confirm(
        "\u30EA\u30F3\u30AF\u753B\u50CF " + total + " \u4EF6\u3092\u3059\u3079\u3066\u57CB\u3081\u8FBC\u307F\u307E\u3059\u3002\n\n" +
        "\u203B \u3053\u306E\u64CD\u4F5C\u306F\u53D6\u308A\u6D88\u3057\u3067\u304D\u307E\u305B\u3093\u3002\n" +
        "\u203B \u30D5\u30A1\u30A4\u30EB\u30B5\u30A4\u30BA\u304C\u5927\u304D\u304F\u306A\u308B\u5834\u5408\u304C\u3042\u308A\u307E\u3059\u3002\n\n" +
        "\u5B9F\u884C\u3057\u307E\u3059\u304B\uFF1F"
    );

    if (!doEmbed) return;

    var succeeded = 0;
    var failed = [];

    // embed() するとコレクションのインデックスがずれるため逆順処理
    for (var i = total - 1; i >= 0; i--) {
        try {
            var item = placed[i];
            var fileName = "";
            try { fileName = item.file.name; } catch (e) { fileName = "PlacedItem " + i; }
            item.embed();
            succeeded++;
        } catch (e) {
            failed.push(fileName + " (" + e.message + ")");
        }
    }

    // 結果メッセージ
    var msg = "\u57CB\u3081\u8FBC\u307F\u5B8C\u4E86: " + succeeded + " / " + total + " \u4EF6\u6210\u529F";
    if (failed.length > 0) {
        msg += "\n\n\u5931\u6557:\n" + failed.join("\n");
    }
    alert(msg);

    // レポートテキストに追記
    if (resultBox) {
        resultBox.text += "\n\n--- \u57CB\u3081\u8FBC\u307F\u5B9F\u884C\u7D50\u679C ---\n" + msg;
    }
}

// 実行
main();
