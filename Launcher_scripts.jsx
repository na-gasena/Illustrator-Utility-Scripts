#targetengine "scriptLauncher"
/*
  Illustrator Script Launcher
  - 同じフォルダにある他の.jsxを起動するための簡易ランチャー
*/

(function () {
    if ($.global._scriptLauncher && $.global._scriptLauncher instanceof Window) {
        $.global._scriptLauncher.active = true;
        return;
    }
    var scriptFolder = File($.fileName).parent;

    var targetScripts = [];

    var dialog = new Window("palette", "Script Launcher");
    $.global._scriptLauncher = dialog;
    dialog.alignChildren = "fill";

    var list = dialog.add("listbox", undefined, [], { multiselect: false });
    list.preferredSize = [300, 220];

    function loadScripts() {
        targetScripts = [];
        var jsxFiles = scriptFolder.getFiles("*.jsx");
        for (var i = 0; i < jsxFiles.length; i++) {
            if (!(jsxFiles[i] instanceof File)) {
                continue;
            }
            if (jsxFiles[i].fsName === File($.fileName).fsName) {
                continue;
            }
            targetScripts.push(jsxFiles[i]);
        }
    }

    function refreshList() {
        loadScripts();
        while (list.items.length > 0) {
            list.remove(list.items[0]);
        }
        for (var i = 0; i < targetScripts.length; i++) {
            var item = list.add("item", targetScripts[i].name);
            item.file = targetScripts[i];
        }
        if (list.items.length > 0) {
            list.selection = 0;
        }
    }

    refreshList();

    var buttonGroup = dialog.add("group");
    buttonGroup.alignment = "right";

    var refreshBtn = buttonGroup.add("button", undefined, "更新");
    var runBtn = buttonGroup.add("button", undefined, "実行", { name: "ok" });
    var cancelBtn = buttonGroup.add("button", undefined, "閉じる", { name: "cancel" });

    refreshBtn.onClick = function () {
        refreshList();
    };

    runBtn.onClick = function () {
        if (!list.selection) {
            alert("スクリプトを選択してください。");
            return;
        }
        var targetFile = list.selection.file;

        if (!targetFile || !targetFile.exists) {
            alert("ファイルが見つかりません: " + targetFile.fsName);
            return;
        }

        runBtn.enabled = false;
        try {
            if (typeof BridgeTalk !== "undefined") {
                var bt = new BridgeTalk();
                bt.target = "illustrator";
                var path = targetFile.fsName.replace(/\\/g, "/");
                bt.body = 'var f = new File("' + path + '"); if (f.exists) { $.evalFile(f); } else { alert("ファイルが見つかりません: ' + path + '"); }';
                bt.onError = function (err) {
                    alert("実行エラー: " + err.body);
                };
                bt.send();
            } else {
                $.evalFile(targetFile);
            }
        } catch (e) {
            alert("実行エラー: " + e);
        } finally {
            runBtn.enabled = true;
            dialog.active = true;
        }
    };

    cancelBtn.onClick = function () {
        dialog.close();
    };

    dialog.onClose = function () {
        $.global._scriptLauncher = null;
    };

    dialog.show();
})();
