import { useStock } from '../../app/data';
import { Loaded } from '../../components/States';
import { Bar, Chip, Stat, type Tone } from '../../components/ui';
import type { CategoryStock, Stock, StockLevel } from '../../api/types';
import { number, plural } from '../../lib/format';

const LEVELS: Record<StockLevel, { name: string; tone: Tone }> = {
  ok: { name: 'Enough', tone: 'good' },
  low: { name: 'Low', tone: 'warn' },
  empty: { name: 'Empty', tone: 'bad' },
};

function Line({
  item,
  most,
  child = false,
}: {
  item: CategoryStock;
  most: number;
  child?: boolean;
}) {
  const level = LEVELS[item.level];
  return (
    <div className="grid grid-cols-[1fr_5rem_5rem] items-center gap-4 border-t border-line py-3 md:grid-cols-[12rem_1fr_6rem_8rem_5rem]">
      <span className={`truncate ${child ? 'pl-4 text-muted' : 'font-bold'}`}>{item.name_en}</span>
      <span className="hidden md:block">
        <Bar
          share={item.unused / most}
          tone={item.level === 'ok' ? 'primary' : 'warn'}
          height={child ? 'h-1.5' : 'h-2.5'}
        />
      </span>
      <span>{number(item.unused)} left</span>
      <span className="hidden text-muted md:block">
        {item.days_left === null ? 'No use this week' : `About ${plural(item.days_left, 'day')}`}
      </span>
      <span className="text-right">
        <Chip tone={level.tone}>{level.name}</Chip>
      </span>
    </div>
  );
}

function Report({ stock }: { stock: Stock }) {
  const most = Math.max(1, ...stock.categories.map((category) => category.unused));
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Unused questions', value: number(stock.unused) },
          { label: 'Games left', value: number(stock.games_left) },
          {
            label: 'Days left',
            value: stock.days_left === null ? 'Unknown' : number(stock.days_left),
          },
          { label: 'Games a day', value: number(Math.round(stock.games_per_day * 10) / 10) },
        ].map((fact) => (
          <div key={fact.label} className="rounded-panel bg-tint p-5">
            <Stat {...fact} />
          </div>
        ))}
      </div>
      {stock.suggest_once_per_player && (
        <p className="rounded-control border-2 border-warning-edge bg-warning px-4 py-3 font-bold text-warning-ink">
          Stock is short and games are busy. Think about “once for each player” in Game settings.
        </p>
      )}
      <div className="rounded-panel border-2 border-line px-5 py-1 [&>div:first-child]:border-t-0">
        {stock.categories.map((category) => [
          <Line key={category.id} item={category} most={most} />,
          ...category.subcategories.map((item) => (
            <Line key={item.id} item={item} most={most} child />
          )),
        ])}
        {stock.categories.length === 0 && (
          <div className="py-8 text-center text-muted">No categories yet.</div>
        )}
      </div>
    </>
  );
}

export function StockTab() {
  const stock = useStock();
  return <Loaded query={stock}>{(data) => <Report stock={data} />}</Loaded>;
}
