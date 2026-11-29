import { Role } from '../types';
import { NavScreenName } from '../context/drawerContext';

export const ROLE_ALLOWED_SCREENS: Record<Role, NavScreenName[]> = {
  owner: ['Home', 'Sites', 'Sales', 'Brokers', 'Reports', 'Progress', 'Attendance', 'Materials', 'Workers', 'Docs'],
  office: ['Home', 'Sites', 'Sales', 'Brokers', 'Progress', 'Attendance', 'Materials', 'Workers', 'Docs'],
  supervisor: ['Home', 'Sites', 'Progress', 'Attendance', 'Materials', 'Workers', 'Docs'],
  accountant: ['Home', 'Sites', 'Sales', 'Brokers', 'Reports', 'Attendance', 'Workers'],
};

export function formatRoleLabel(role?: Role | null): string {
  if (!role) return 'Staff';
  if (role === 'office') return 'Staff';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function canAccessScreen(role: Role | undefined | null, screen: NavScreenName): boolean {
  if (!role) return false;
  const list = ROLE_ALLOWED_SCREENS[role];
  return list ? list.includes(screen) : false;
}

export function canManageSites(role?: Role | null): boolean {
  return role === 'owner';
}

export function canDeleteSite(role?: Role | null): boolean {
  return role === 'owner';
}

export function canManageInventory(role?: Role | null): boolean {
  return role === 'owner';
}

export function canDeleteInventory(role?: Role | null): boolean {
  return role === 'owner';
}

export function canManageSales(role?: Role | null): boolean {
  return role === 'owner' || role === 'office';
}

export function canRecordPayments(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'accountant';
}

export function canManageMaterials(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'supervisor';
}

export function canDeleteMaterial(role?: Role | null): boolean {
  return role === 'owner';
}

export function canManageWorkers(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'supervisor';
}

export function canDeleteWorker(role?: Role | null): boolean {
  return role === 'owner';
}

export function canMarkAttendance(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'supervisor';
}

export function canManageProgress(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'supervisor';
}

export function canDeleteProgress(role?: Role | null): boolean {
  return role === 'owner';
}

export function canManageBrokers(role?: Role | null): boolean {
  return role === 'owner' || role === 'office';
}

export function canDeleteBroker(role?: Role | null): boolean {
  return role === 'owner';
}

export function canRecordBrokerPayout(role?: Role | null): boolean {
  return role === 'owner' || role === 'accountant';
}

export function canManageDocs(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'supervisor';
}

export function canDeleteDocs(role?: Role | null): boolean {
  return role === 'owner';
}

export function canViewFinancials(role?: Role | null): boolean {
  return role === 'owner' || role === 'office' || role === 'accountant';
}
