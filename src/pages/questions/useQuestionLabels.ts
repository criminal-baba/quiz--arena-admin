import { useCategories, useStaff } from '../../app/data';
import { useMe } from '../../app/session';
import type { Question } from '../../api/types';
import { isAdmin } from '../../lib/roles';

export const DIFFICULTY_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
export const KIND_NAMES = { normal: 'Normal', current: 'Current news', important: 'Important' };
export const STATUS_NAMES = {
  pending: 'Waiting',
  active: 'In use',
  retired: 'Retired',
  rejected: 'Rejected',
};
export const LETTERS = ['A', 'B', 'C', 'D'];

export function useQuestionLabels() {
  const me = useMe();
  const categories = useCategories().data ?? [];
  const staff = useStaff(isAdmin(me)).data ?? [];

  const place = (subcategoryId: string) => {
    const child = categories.find((item) => item.id === subcategoryId);
    const parent = categories.find((item) => item.id === child?.parent_id);
    return child ? `${parent?.name_en ?? ''} / ${child.name_en}` : '…';
  };

  const person = (id: Question['created_by']) => {
    if (!id) {
      return 'the system';
    }
    if (id === me.id) {
      return 'you';
    }
    const found = staff.find((item) => item.id === id);
    return found ? found.display_name || found.username : 'another staff member';
  };

  return { place, person };
}
