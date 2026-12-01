import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Client, Provider, cacheExchange, gql, useQuery } from 'urql';
import { delay, filter, fromValue, mergeMap, pipe } from 'wonka';

const ItemQuery = gql`
  query Item($id: ID!) {
    item(id: $id) { id name }
  }
`;

// Stands in for a server: answers every query after 20 ms.
const fakeFetchExchange = () => (operations$) => pipe(
  operations$,
  filter((operation) => operation.kind === 'query'),
  mergeMap((operation) => pipe(
    fromValue({
      operation,
      data: { item: { __typename: 'Item', id: operation.variables.id, name: `item ${operation.variables.id}` } },
      stale: false,
      hasNext: false,
    }),
    delay(20),
  )),
);

const client = new Client({ url: '/graphql', exchanges: [cacheExchange, fakeFetchExchange] });

// A minimal external store, read the way react-redux's useSelector reads one.
let current = 'b';
const listeners = new Set();
const store = {
  get: () => current,
  set: (value) => { current = value; listeners.forEach((listener) => listener()); },
  subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
};

let renders = 0;
const countRender = () => { renders += 1; window.renders = renders; };

function Item() {
  countRender();
  const id = useSyncExternalStore(store.subscribe, () => store.get());
  const [{ data }] = useQuery({ query: ItemQuery, variables: { id } });
  return <p id="item">Item: {data ? data.item.name : 'loading'}</p>;
}

// Starts querying the item Item currently shows once something is selected.
function Sibling({ selected }) {
  countRender();
  const [{ data }] = useQuery({ query: ItemQuery, variables: { id: selected ? 'a' : 'none' } });
  return <p>Sibling: {data ? data.item.name : 'loading'}</p>;
}

function App() {
  const [selected, setSelected] = useState(false);
  // Like an effect that dispatches a store action after the selection changed.
  useEffect(() => { if (selected) store.set('b'); }, [selected]);
  return (
    <>
      <ol>
        <li>Wait for "Item: item b".</li>
        <li><button type="button" id="show-a" onClick={() => store.set('a')}>Show item a</button> and wait for "Item: item a".</li>
        <li><button type="button" id="select" onClick={() => setSelected(true)}>Select</button> The tab freezes.</li>
      </ol>
      <Sibling selected={selected} />
      <Item />
    </>
  );
}

createRoot(document.getElementById('root')).render(<Provider value={client}><App /></Provider>);
