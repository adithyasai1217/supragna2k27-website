import { CENTRAL_EVENTS } from './festival.ts';
/** Central lineup in the order supplied on the current poster. */
export const POSTER_CENTRAL_IDS = ['robo-war', 'gatequest', 'ai-video-innovation', 'e-poster', 'e-revive', 'pitchcraft'] as const;
export const POSTER_CENTRAL_EVENTS = POSTER_CENTRAL_IDS.map(id => {
  const event = CENTRAL_EVENTS.find(event => event.id === id);
  if (!event) throw new Error(`Central event missing: ${id}`);
  return { event, registrationHref: `/register?school=central&event=${id}` };
});
