# 美住町周辺のパン屋 営業日ガイド

茅ヶ崎市美住町を起点に、近隣のパン屋を曜日別の営業時間・特徴・公式リンクで探せる静的サイトです。

公開URL: https://makikub.github.io/chigasaki-bakery-hours/

## 構成

- `index.html` — ページ構造と店舗カードのテンプレート
- `styles.css` — レスポンシブ対応を含むビジュアル
- `app.js` — 曜日選択、営業予定フィルター、季節営業・臨時休業の表示
- `data/shops.json` — 店舗情報、情報源、週間営業データ

## ローカル確認

`fetch()` でJSONを読むため、ファイルを直接開かずローカルサーバーを使用します。

```sh
python3 -m http.server 4173
```

その後、`http://127.0.0.1:4173/` を開きます。

## 店舗データの更新

通常の週間営業は `schedule`、期間限定の営業時間は `seasonalSchedules`、連続する臨時休業は `temporaryClosures` に記録します。

休みは `null`、営業日が確定できない曜日は `"irregular"` です。情報を更新したら、店舗ごとの `verifiedAt` と `meta.updatedAt` も更新します。

```json
{
  "schedule": {
    "sun": null,
    "mon": "09:00–17:00",
    "tue": "irregular"
  },
  "seasonalSchedules": [
    {
      "from": "2026-07-01",
      "to": "2026-08-31",
      "schedule": {
        "mon": "09:00–12:00 / 15:00–18:00"
      }
    }
  ]
}
```

## 公開

GitHub Pages は `main` ブランチのルートを公開元に設定済みです。`main` へpushすると自動で反映されます。
