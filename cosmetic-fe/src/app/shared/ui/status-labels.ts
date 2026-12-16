import { StatusEntity } from '../../core/models/api.models';

export function rawStatus(status: StatusEntity | string | undefined | null): string {
  return !status ? '' : typeof status === 'string' ? status : status.status ?? '';
}

export function statusLabel(status: StatusEntity | string | undefined | null): string {
  const value = rawStatus(status);
  const key = value.trim().toUpperCase();
  if (key.includes('PENDING') && key.includes('DELIVERY')) return 'Pendiente de entrega';
  if (key.includes('PROGRESS') || key.includes('PROCESS')) return 'En progreso';
  if (key.includes('DONE') || key.includes('COMPLET') || key.includes('DELIVERED')) return 'Completado';
  if (key.includes('CANCEL')) return 'Cancelado';
  if (key.includes('DELETE') || key.includes('REMOVED')) return 'Eliminado';
  return value || 'Sin estado';
}

export function statusKind(status: StatusEntity | string | undefined | null): 'success' | 'warning' | 'danger' | 'info' {
  const key = rawStatus(status).toUpperCase();
  if (key.includes('DONE') || key.includes('COMPLET') || key.includes('DELIVERED')) return 'success';
  if (key.includes('PENDING') || key.includes('PROGRESS') || key.includes('PROCESS')) return 'warning';
  if (key.includes('CANCEL') || key.includes('DELETE') || key.includes('FAIL')) return 'danger';
  return 'info';
}
