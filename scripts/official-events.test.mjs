import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OFFICIAL_DEPARTMENTS as departments, OFFICIAL_CENTRAL_EVENTS as central, applyOfficialDepartment } from '../src/data/officialEvents.ts';
import { engineeringDepartmentsData } from '../src/data/engineeringDepartments.ts';
import { scienceDepartmentsData, managementDepartmentsData } from '../src/data/schoolsData.ts';
import { CENTRAL_EVENTS } from '../src/data/festival.ts';
import { DOCUMENT_EVENT_GROUPS, DOCUMENT_EVENT_COUNT } from '../src/data/documentEvents.ts';
import { registrationContext } from '../src/data/registrationContext.ts';

test('the public catalogue contains all 29 document events with valid registration context', () => {
  const entries = DOCUMENT_EVENT_GROUPS.flatMap(group => group.events);
  assert.equal(DOCUMENT_EVENT_COUNT, 29);
  assert.equal(new Set(entries.map(({event}) => event.id)).size, 29);
  assert.equal(new Set(entries.map(({event}) => event.sourceDocument)).size, 7);
  for (const {event, registrationHref} of entries) {
    assert(event.sourceDocument);
    assert.equal(registrationContext(new URLSearchParams(registrationHref.split('?')[1])).invalid, false);
  }
  assert(!entries.some(({event}) => event.id === 'e-revive'));
});

test('all seven supplied documents are represented with complete event lists', () => {
  const expected = { mba: ['Corporate Chanakya', 'What’s Your Worth', 'Market Mania', 'Next-Gen Manager', 'Inter-Premier League (IPL) - Auction Arena', 'Chitralahari'], mca: ['MedhaX', 'Debug Quest', 'Code Storm', 'StartUp Spark'], ce: ['Bridge It', 'Seismic Table', 'Auto CAD', 'Civil Quest'], eee: ['Circuit Warriors', 'IOT Race to Innovation', 'The Mystery Quest', 'Lens & Legends'], eie: ['CIRCUITRIX', 'REVERSE X', 'TECH RUSH', 'REEL ROULETTE'], me: ['Technical Quiz', '2D Drafting (AutoCAD)', 'Screw It', 'JAM (Just A Minute)', 'Lathe War'] };
  for (const [id,names] of Object.entries(expected)) assert.deepEqual(departments[id].events.map(e=>e.name),names);
  const events=[...Object.values(departments).flatMap(d=>d.events),...Object.values(central)];
  assert.equal(events.length,29);
  assert.equal(new Set(events.map(e=>e.sourceDocument)).size,7);
  assert.equal(new Set(events.map(e=>e.id)).size,29);
  for(const e of events){
    if (!e.id.startsWith('ce-')) {
      assert.equal(e.schedule,'To be announced');
      assert.equal(e.venue,'To be announced');
    }
    assert.equal(e.prizePool,'To be announced');
    for(const c of e.coordinators) assert(!c.contact || /^[6-9]\d{9}$/.test(c.contact),`${e.id}: malformed coordinator phone`);
  }
});

test('document-specific eligibility, timing and contest limits remain intact', () => {
  assert.equal(central.gatequest.eligibility,'ECE, EIE and EEE students');
  assert.match(central.gatequest.about,/locked in a room/);
  assert.match(central.gatequest.rules.join(' '),/time penalty/);
  const robot=central['robo-war'].rules.join(' ');
  for(const phrase of ['55 × 55 × 60','45 kg','0.6','24 V','30 seconds','three seconds','50-point','two minutes'])assert(robot.includes(phrase),phrase);
  assert.match(departments.eee.events[3].rules.join(' '),/8-10 minutes/);
  assert.match(departments.eee.events[3].rules.join(' '),/60-90 minutes/);
  assert.equal(departments.mba.events.filter(e=>e.format==='Formal').length,4);
  assert.equal(departments.mba.events.filter(e=>e.format==='Informal').length,2);
  assert.equal(departments.eee.events[2].awards,'First prize only');
  assert.equal(departments.eie.events[0].coordinators[0].contact,'7661004666');
  assert.equal(departments.ce.events[2].eligibility,'Civil, Mechanical and Electrical students');
  for(const e of [...departments.me.events,...departments.eie.events,central['robo-war']])assert.equal(e.eligibility,'Open to all students');
});

test('official replacements retain departments and leave unrelated events unchanged', () => {
  const untouched={id:'cse',events:[{id:'cse-old'}]};
  assert.equal(applyOfficialDepartment(untouched),untouched);
  const original={id:'me',code:'ME',events:[{id:'old'}]};
  const updated=applyOfficialDepartment(original);
  assert.equal(updated.id,'me');assert.equal(updated.code,'ME');assert.equal(updated.events.length,5);
  assert.deepEqual(original.events,[{id:'old'}]);
});

test('the actual public school and central exports use the supplied lists', () => {
  const actual=[...engineeringDepartmentsData,...scienceDepartmentsData,...managementDepartmentsData];
  for(const [id,official] of Object.entries(departments))assert.equal(actual.find(d=>d.id===id)?.events,official.events,`${id}: public data must use the official list`);
  assert.equal(engineeringDepartmentsData.reduce((n,d)=>n+d.events.length,0),26);
  assert.equal(scienceDepartmentsData.reduce((n,d)=>n+d.events.length,0),7);
  assert.equal(managementDepartmentsData[0].events.length,6);
  assert.equal(CENTRAL_EVENTS.length,7);
  assert.equal(CENTRAL_EVENTS.find(e=>e.id==='gatequest').eligibility,central.gatequest.eligibility);
  assert.deepEqual(CENTRAL_EVENTS.find(e=>e.id==='robo-war').rules,central['robo-war'].rules);
});

test('Civil Engineering uses the latest supplied PDF venues and both-day timings', () => {
  const events = departments.ce.events;
  assert.deepEqual(events.map(e => e.venue), ['Transportation Lab', 'Strength of Materials Lab', 'CE-105', 'CE-217']);
  assert.deepEqual(events.map(e => e.schedule), [
    '19 February 2027, 11:30 AM & 20 February 2027, 2:00 PM',
    '19 February 2027, 2:30 PM & 20 February 2027, 2:30 PM',
    '20 February 2027, 11:30 AM', '20 February 2027, 9:30 AM',
  ]);
  assert(events.every(e => e.sourceDocument === 'LIST OF EVENTS FOR SUPRAGNA.pdf'));
  assert.deepEqual(events.map(e => e.coordinators[0].contact), ['9959032163', '9030206395', '9440174488', '9441009894']);
});
