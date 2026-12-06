import { useState } from 'react';
import { patch, post } from '../../api/client';
import { errorText } from '../../api/errorText';
import type { Category } from '../../api/types';
import { useCategories } from '../../app/data';
import { useAction } from '../../app/useAction';
import { Dialog } from '../../components/Dialog';
import { Field, Input } from '../../components/fields';
import { Empty, Loaded } from '../../components/States';
import { Button, Switch } from '../../components/ui';

type Editing = { category?: Category; parent?: Category };

function CategoryDialog({ category, parent, onClose }: Editing & { onClose: () => void }) {
  const [english, setEnglish] = useState(category?.name_en ?? '');
  const [bangla, setBangla] = useState(category?.name_bn ?? '');
  const [problem, setProblem] = useState('');
  const names = { name_en: english.trim(), name_bn: bangla.trim() };
  const save = useAction(
    () =>
      category
        ? patch(`/admin/categories/${category.id}`, names)
        : post('/admin/categories', { ...names, parent_id: parent?.id ?? null }),
    { inline: true, done: 'Category saved', after: onClose },
  );

  const title = category
    ? 'Rename category'
    : parent
      ? `New subcategory in ${parent.name_en}`
      : 'New category';

  return (
    <Dialog
      title={title}
      action="Save"
      busy={save.isPending}
      problem={problem || (save.error ? errorText(save.error) : '')}
      onSubmit={() => {
        if (!names.name_en || !names.name_bn) {
          setProblem('Write the name in both languages.');
        } else {
          setProblem('');
          save.mutate();
        }
      }}
      onClose={onClose}
    >
      <Field label="Name in English">
        <Input
          maxLength={80}
          value={english}
          onChange={(event) => setEnglish(event.target.value)}
        />
      </Field>
      <Field label="Name in Bangla">
        <Input
          lang="bn"
          maxLength={80}
          value={bangla}
          onChange={(event) => setBangla(event.target.value)}
        />
      </Field>
    </Dialog>
  );
}

function Line({
  category,
  main = false,
  onRename,
}: {
  category: Category;
  main?: boolean;
  onRename: () => void;
}) {
  const turn = useAction(
    () => patch(`/admin/categories/${category.id}`, { is_active: !category.is_active }),
    { done: category.is_active ? 'Category turned off' : 'Category turned on' },
  );
  return (
    <div className="flex items-center gap-3 border-t border-line py-1.5">
      <span className={`min-w-0 flex-1 leading-snug break-words ${main ? 'text-strong' : ''}`}>
        <span className={`block ${main ? 'font-bold' : ''}`}>{category.name_en}</span>
        <span lang="bn" className="block text-small text-muted">
          {category.name_bn}
        </span>
      </span>
      <Button variant="link" aria-label={`Rename ${category.name_en}`} onClick={onRename}>
        Rename
      </Button>
      <Switch
        label={`Use ${category.name_en} in games`}
        checked={category.is_active}
        disabled={turn.isPending}
        onChange={() => turn.mutate()}
      />
    </div>
  );
}

export function Categories() {
  const categories = useCategories();
  const [editing, setEditing] = useState<Editing | null>(null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">A category that is off is left out of new games.</p>
        <Button variant="secondary" onClick={() => setEditing({})}>
          Add a category
        </Button>
      </div>
      <Loaded query={categories}>
        {(items) => {
          const top = items.filter((item) => !item.parent_id);
          return top.length === 0 ? (
            <Empty title="No categories yet">
              Add a category, then a subcategory, before writing questions.
            </Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {top.map((parent) => (
                <section
                  key={parent.id}
                  aria-label={parent.name_en}
                  className="flex flex-col rounded-panel border-2 border-line px-5 py-2 [&>div:first-child]:border-t-0"
                >
                  <Line category={parent} main onRename={() => setEditing({ category: parent })} />
                  {items
                    .filter((item) => item.parent_id === parent.id)
                    .map((child) => (
                      <Line
                        key={child.id}
                        category={child}
                        onRename={() => setEditing({ category: child })}
                      />
                    ))}
                  <div className="mt-auto flex justify-end border-t border-line pt-1">
                    <Button variant="link" onClick={() => setEditing({ parent })}>
                      Add a subcategory
                    </Button>
                  </div>
                </section>
              ))}
            </div>
          );
        }}
      </Loaded>
      {editing && <CategoryDialog {...editing} onClose={() => setEditing(null)} />}
    </>
  );
}
