import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { get, query } from '../api/client';
import type {
  Category,
  Duplicate,
  LiveRoom,
  Maintenance,
  Notices,
  Page,
  PlayerSummary,
  Question,
  Staff,
  Stock,
} from '../api/types';

const LIVE_MS = 5000;

export function useQuestions(params: Record<string, string | number | boolean | undefined>) {
  const path = query('/admin/questions', params);
  return useQuery({
    queryKey: ['questions', path],
    queryFn: () => get<Page<Question>>(path),
    placeholderData: keepPreviousData,
  });
}

export const useWaiting = () => useQuestions({ needs_review: true, limit: 100 });

export function useDuplicates(enabled: boolean) {
  return useQuery({
    queryKey: ['duplicates'],
    queryFn: () => get<Page<Duplicate>>('/admin/questions/duplicates?limit=50'),
    enabled,
  });
}

export function useLiveRooms(enabled: boolean) {
  return useQuery({
    queryKey: ['live-rooms'],
    queryFn: () => get<LiveRoom[]>('/admin/rooms/live'),
    enabled,
    refetchInterval: LIVE_MS,
  });
}

export function useMaintenance(enabled: boolean) {
  return useQuery({
    queryKey: ['maintenance'],
    queryFn: () => get<Maintenance>('/admin/maintenance'),
    enabled,
    refetchInterval: LIVE_MS * 4,
  });
}

export function useNotices() {
  return useQuery({
    queryKey: ['notices'],
    queryFn: () => get<Notices>('/notices'),
    refetchInterval: LIVE_MS * 6,
  });
}

export function useStock() {
  return useQuery({ queryKey: ['stock'], queryFn: () => get<Stock>('/admin/stock') });
}

export function useSummary() {
  return useQuery({
    queryKey: ['player-summary'],
    queryFn: () => get<PlayerSummary>('/admin/players/summary'),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => get<Category[]>('/admin/categories'),
  });
}

export function useStaff(enabled: boolean) {
  return useQuery({
    queryKey: ['staff'],
    queryFn: () => get<Staff[]>('/admin/staff'),
    enabled,
  });
}
