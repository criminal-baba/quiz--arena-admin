import {
  CircleQuestionMark,
  Coins,
  House,
  Megaphone,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Admin, Role } from '../api/types';

type Screen = { path: string; name: string; icon: LucideIcon; roles: Role[] };

const ALL: Role[] = ['super_admin', 'admin', 'moderator'];
const ADMINS: Role[] = ['super_admin', 'admin'];

export const SCREENS: Screen[] = [
  { path: '/', name: 'Home', icon: House, roles: ALL },
  { path: '/players', name: 'Players', icon: Users, roles: ALL },
  { path: '/questions', name: 'Questions', icon: CircleQuestionMark, roles: ALL },
  { path: '/rooms', name: 'Rooms', icon: Ticket, roles: ADMINS },
  { path: '/news', name: 'News and pause', icon: Megaphone, roles: ADMINS },
  { path: '/coins', name: 'Coins', icon: Coins, roles: ADMINS },
  { path: '/staff', name: 'Staff', icon: ShieldCheck, roles: ADMINS },
  { path: '/activity', name: 'Activity', icon: ScrollText, roles: ALL },
  { path: '/settings', name: 'Game settings', icon: SlidersHorizontal, roles: ADMINS },
];

export const screensFor = (me: Admin) => SCREENS.filter((screen) => screen.roles.includes(me.role));
