import { CENTRAL_EVENTS } from './festival.ts';
import { schoolsConfigMap } from './schoolsData.ts';

/** URL parameters are hints, never proof of eligibility or an event booking. */
export function registrationContext(params: URLSearchParams): { name?: string; invalid: boolean } {
  const id = params.get('event');
  if (!id) return { invalid: false };
  if (params.get('school') === 'central') {
    const event = CENTRAL_EVENTS.find(event => event.id === id);
    return event ? { name: event.name, invalid: false } : { invalid: true };
  }
  const config = Object.values(schoolsConfigMap).find(config => config.id === params.get('school'));
  const department = config?.departments.find(department => department.id === params.get('dept'));
  const event = department?.events.find(event => event.id === id);
  return event ? { name: `${event.name} · ${department!.name}`, invalid: false } : { invalid: true };
}
