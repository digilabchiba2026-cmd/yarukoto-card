# ソースの置き場所

| フォルダ | 何の版か | 方針 |
|---|---|---|
| `src/web/` | Web版（学校配布版。`index.html` になる） | **仕様は固定**。直すのは不具合だけ |
| `src/app/` | iPhoneアプリ版（`ios-app/www/index.html` になる） | スキンなど新しい機能はここだけに入れる |
| `relay/` | 中継役（Google Apps Script） | 両方の版で共通 |

ビルド：`python3 tools/build.py web` / `python3 tools/build.py app`（アプリ版は先に `ios-app` で `npm ci`）

**混ぜて使えるようにする約束**：親子をつなぐデータの形（`logic.js` の状態と操作、つなぐリンク、中継のやり取り）は、両方の版で同じに保つ。アプリ版で増やす情報は、Web版が知らなくても壊れないもの（無視されるもの）にする。スキンはその端末の中だけに保存し、やり取りには載せない。
