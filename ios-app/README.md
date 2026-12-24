# やることカード iPhoneアプリ版

Web版（リポジトリ直下の `index.html`）を Capacitor で iPhone アプリにしたものです。

- `www/index.html` … アプリの中身（Web版と同じしくみ。ビルド用スクリプトで作ります）
- `ios/` … iPhone のプロジェクト（Xcode / Codemagic でビルド）
- ビルドと TestFlight への送信は、リポジトリ直下の `codemagic.yaml` で行います（Mac は不要）

アプリだけの機能：QRコードの読み取りでつなぐ、さわったときのふるえ、毎日のおしらせ（通知）、データの二重保存。
