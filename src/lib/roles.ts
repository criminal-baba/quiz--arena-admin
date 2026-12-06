import type { Admin, Permission, Role } from '../api/types';

export const ROLE_NAMES: Record<Role, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  moderator: 'Moderator',
};

export const PERMISSION_NAMES: Record<Permission, string> = {
  adjust_coins: 'adjust coins',
  delete_accounts: 'delete accounts',
};

export const MIN_PASSWORD = 12;

export const isAdmin = (me: Admin) => me.role !== 'moderator';

export const isSuper = (me: Admin) => me.role === 'super_admin';

export const can = (me: Admin, permission: Permission) => me.permissions.includes(permission);

export function roleName(role: string | null) {
  return role && role in ROLE_NAMES ? ROLE_NAMES[role as Role] : 'System';
}
