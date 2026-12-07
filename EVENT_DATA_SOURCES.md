# Supplied event updates

The public data in `src/data/officialEvents.ts` comes from the seven organiser
attachments supplied on 7 December 2026. Unrelated departments are preserved.

| Source | Website destination | Entries |
| --- | --- | ---: |
| SOM Events  2K27.docx | Management / Business Management | 6 |
| LIST OF EVENTS FOR SUPRAGNA-MCA-27.pdf | Science / MCA | 4 |
| SUPRAGNA_2027 EEE Dept Events .pdf | Engineering / EEE | 4 |
| SUPRAGNA 2K27 EVENTS AND RULES FROM MECHANICAL.docx | Engineering / Mechanical, plus central Robo War | 5 + 1 |
| EIE Depatment events 23.11.2026.docx | Engineering / EIE | 4 |
| LIST OF EVENTS FOR SUPRAGNA-27.pdf | Engineering / Civil | 4 |
| ECE-CENTRAL-EVENT-SUPRAGNA-2027.docx | Central GateQuest | 1 |

Only supplied eligibility, team limits, rules, awards and coordinator contacts
are published for these entries. Missing schedules, venues, prize amounts and
team limits remain "To be announced". No new fee or registration condition has
been inferred from these documents. Coordinator phone links use the digits in
the source, with the Indian country code added for dialling.

Following the organiser's subsequent instruction, events without a supplied
eligibility restriction now say "Open to all students". Explicit eligibility
requirements from the documents remain unchanged.

The Mechanical document lists Lathe War after its initial four-event index;
all five department events are included. Robo War is placed in central events,
not duplicated as a Mechanical department event. Likewise, the ECE attachment
updates central GateQuest, leaving unrelated ECE department entries unchanged.

The SOM sheet's "(2k26)" suffix and Mechanical sheet's reference to "AFOSEC"
are not carried into the current festival's event names/descriptions. Their
event rules are retained.

The Robo War weight clause says "no-board power supply" and gives a 0.6 ×
actual-weight calculation. Its intended application is unclear. The public
rules retain the stated figures and explicitly ask entrants to confirm the
weighing method with organisers before building. This needs organiser review.

Regression coverage: `scripts/official-events.test.mjs` checks all 29 entries,
the seven-source coverage, rule limits, eligibility and valid contact digits.
