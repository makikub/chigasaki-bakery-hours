# 近所のパン屋カレンダー

茅ヶ崎の近所のパン屋の営業日を、曜日ごとにまとめて見れる超シンプルな静的サイトです。

## 構成
- `index.html` - 画面
- `styles.css` - 見た目
- `app.js` - 表示ロジック
- `data/shops.json` - パン屋データ

ビルド不要なので、GitHub Pages にそのまま置けます。

## 更新方法
1. `data/shops.json` の `shops` に店を追加
2. `schedule` は `sun` ~ `sat` に営業時間を書く
3. 休みは `null`
4. 不定営業は `"irregular"`

例:

```json
{
  "name": "○○ベーカリー",
  "area": "茅ヶ崎駅南口",
  "note": "売り切れ次第終了",
  "links": {
    "Instagram": "https://...",
    "Google Maps": "https://..."
  },
  "schedule": {
    "sun": null,
    "mon": "09:00-17:00",
    "tue": "09:00-17:00",
    "wed": null,
    "thu": "09:00-17:00",
    "fri": "09:00-17:00",
    "sat": "08:00-16:00"
  }
}
```

## GitHub Pages で公開
1. 新しい GitHub repo を作る
2. このフォルダの中身を push
3. GitHub の `Settings -> Pages`
4. `Deploy from a branch`
5. Branch は `main` / Folder は `/ (root)`

これで公開できます。

## さらに安く運用するなら
- まずは手で `shops.json` を更新
- 運用が固まったら Google Sheets 連携や CMS を考える
- 最初から仕組みを重くしないのがおすすめ
