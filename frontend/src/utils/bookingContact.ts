import type { Booking, Customer } from '../types';

export function isBookingContact(customer: Customer, booking: Pick<Booking, 'siteId' | 'customerId' | 'buyerName' | 'buyerPhone' | 'unitRef'>): boolean {
  if (booking.siteId !== customer.siteId) return false;
  if (booking.customerId) return booking.customerId === customer.id;
  const normalize = (value?: string) => value?.trim().toLowerCase() || '';
  if (normalize(customer.name) !== normalize(booking.buyerName)) return false;
  const phone = (value?: string) => value?.replace(/\D/g, '').slice(-10);
  if (customer.phone && booking.buyerPhone) return phone(customer.phone) === phone(booking.buyerPhone);
  return !customer.unitRef || !booking.unitRef || normalize(customer.unitRef) === normalize(booking.unitRef);
}
