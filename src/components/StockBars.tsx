import type { Stock } from '../api/types';
import { number, plural } from '../lib/format';
import { Bar } from './ui';

export function stockLine(stock: Stock) {
  const base = `${number(stock.unused)} unused, enough for ${plural(stock.games_left, 'game')}`;
  return stock.days_left === null
    ? `${base}.`
    : `${base}, about ${plural(stock.days_left, 'day')}.`;
}

export function StockBars({ stock }: { stock: Stock }) {
  const most = Math.max(1, ...stock.categories.map((category) => category.unused));
  if (stock.categories.length === 0) {
    return <p className="text-muted">Add categories and questions to see the stock here.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {stock.categories.map((category) => (
        <li
          key={category.id}
          className="grid grid-cols-[10rem_1fr_3rem] items-center gap-3 text-small"
        >
          <span className="truncate">{category.name_en}</span>
          <Bar share={category.unused / most} tone={category.level === 'ok' ? 'primary' : 'warn'} />
          <span className="text-right font-bold">{number(category.unused)}</span>
        </li>
      ))}
    </ul>
  );
}
