# urql useQuery render loop on React 18

```sh
npm install
npm run dev
```

1. Wait for "Item: item b".
2. Click "Show item a" and wait for "Item: item a".
3. Click "Select". The tab freezes.

Freezes with urql 5.0.4 and React 18.3.1. Works with `ReactDOM.render` or React 19.
