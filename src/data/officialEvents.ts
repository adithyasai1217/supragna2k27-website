import type { CompetitionEvent, DepartmentItem } from './engineeringDepartments';

const TBA = 'To be announced';
const SOURCES = {
  mba: 'SOM Events  2K27.docx',
  mca: 'LIST OF EVENTS FOR SUPRAGNA-MCA-27.pdf',
  eee: 'SUPRAGNA_2027 EEE Dept Events .pdf',
  me: 'SUPRAGNA 2K27 EVENTS AND RULES FROM MECHANICAL.docx',
  eie: 'EIE Depatment events 23.11.2026.docx',
  ce: 'LIST OF EVENTS FOR SUPRAGNA.pdf',
  ece: 'ECE-CENTRAL-EVENT-SUPRAGNA-2027.docx',
};
const faculty = (name: string, contact = '') => ({ name, contact, role: 'Faculty coordinator' });
const student = (name: string, contact: string) => ({ name, contact, role: 'Student coordinator' });
const event = (sourceDocument: string, id: string, name: string, about: string, details: Partial<CompetitionEvent> = {}): CompetitionEvent => ({
  id, name, about, sourceDocument, category: 'Technical', tagline: '',
  prizePool: TBA, schedule: TBA, venue: TBA, teamSize: TBA, eligibility: 'Open to all students', rules: [], coordinators: [], ...details,
});

/** Supplied document facts, with the organiser's open-to-all default for unspecified eligibility. */
export const OFFICIAL_DEPARTMENTS: Record<string, Partial<DepartmentItem> & { events: CompetitionEvent[] }> = {
  mba: {
    name: 'Business Management',
    domain: 'Management, Markets & Leadership',
    description: 'Formal and informal management events covering business knowledge, stock trading, product ideas, leadership, auctions and cinema quizzes.',
    publishedContacts: [faculty('Dr. N. Sailaja', '9985363456'), faculty('Mr. Akshay Kumar', '9642417937'), student('P. Ajay', '7702510288'), student('P. Sujan', '6300372930')],
    events: [
      event(SOURCES.mba, 'mba-1', 'Corporate Chanakya', 'Test your knowledge of core management concepts, contemporary corporate affairs, business economics, finance, marketing, human resources, entrepreneurship and general aptitude.', {
        category: 'Management', format: 'Formal', eligibility: 'Graduates and postgraduates', teamSize: '2-3 members',
        coordinators: [faculty('Ms. Ruchi Shukla', '7782837151'), faculty('Dr. B. Hari Babu', '9985466701')],
      }),
      event(SOURCES.mba, 'mba-2', 'What’s Your Worth', 'Simulate real-time stock trading using the open outcry system, vocally bidding and asking for stock prices.', {
        category: 'Management', format: 'Formal', eligibility: 'Graduates and postgraduates', teamSize: '2-3 members', coordinators: [faculty('Dr. K. Raghuveer', '9441064888')],
      }),
      event(SOURCES.mba, 'mba-3', 'Market Mania', 'An industry such as technology, healthcare, FMCG or sustainability is assigned on the spot. Brainstorm and finalise a business or product idea.', {
        category: 'Management', format: 'Formal', eligibility: 'Graduates and postgraduates', teamSize: '2-3 members', coordinators: [faculty('Dr. T. Prameela', '8333883586')],
      }),
      event(SOURCES.mba, 'mba-4', 'Next-Gen Manager', 'Tackle real-world business scenarios that test your ability to innovate, strategise and lead in a rapidly evolving corporate environment.', {
        category: 'Management', format: 'Formal', eligibility: 'Graduates and postgraduates', teamSize: 'Individual', coordinators: [faculty('Dr. Swarnamai Tiwari', '7005038606')],
      }),
      event(SOURCES.mba, 'mba-5', 'Inter-Premier League (IPL) - Auction Arena', 'Build team spirit and group dynamism through financial decision-making, investment decisions and bidding techniques.', {
        category: 'Management', format: 'Informal', eligibility: 'Graduates and postgraduates', teamSize: '2-3 members', coordinators: [faculty('Mr. Ch. Akshay Kumar', '9642417937')],
      }),
      event(SOURCES.mba, 'mba-6', 'Chitralahari', 'A fun, interactive meme and movie quiz testing cinema knowledge, observation, teamwork, quick decision-making and speed through visual and meme questions.', {
        category: 'Cultural', format: 'Informal', eligibility: 'Graduates and postgraduates', teamSize: '2-3 members', coordinators: [faculty('Dr. Shahnazuddin', '7661025903'), faculty('Mr. Ch. Akshay Kumar', '9642417937')],
      }),
    ],
  },
  mca: {
    domain: 'Research, Programming & Entrepreneurship',
    description: 'Computer Applications events bring together original research, debugging, coding challenges and startup ideas for undergraduate and postgraduate students.',
    events: [
      event(SOURCES.mca, 'mca-1', 'MedhaX', 'Showcase original research ideas, discoveries and innovative solutions. MedhaX promotes scientific exploration, knowledge sharing, interdisciplinary collaboration, critical thinking and technological advancement, helping young researchers make meaningful contributions to society.', {
        eligibility: 'Any UG/PG students', coordinators: [faculty('Mrs. M. Prasanna Lakshmi', '9491753743'), faculty('Mrs. M. Sai Kumari', '9247783043')],
      }),
      event(SOURCES.mca, 'mca-2', 'Debug Quest', 'Identify coding errors, analyse program behaviour and develop effective debugging solutions. This interactive challenge develops programming knowledge, logical reasoning, analytical thinking, coding accuracy and practical problem-solving skills.', {
        eligibility: 'Any UG/PG students', coordinators: [faculty('Dr. K. Parish Venkata Kumar', '8885546985'), faculty('Mrs. T. Hema Latha', '7995363768')],
      }),
      event(SOURCES.mca, 'mca-3', 'Code Storm', 'Showcase programming skills, logical thinking and coding creativity by solving coding challenges, exploring innovative ideas and developing technical solutions. Compete and collaborate to turn ideas into technological innovations.', {
        eligibility: 'Any UG/PG students', coordinators: [faculty('Dr. K. Anji Reddy', '9949085558'), faculty('Mr. J. Hari Krishna', '9849311247')],
      }),
      event(SOURCES.mca, 'mca-4', 'StartUp Spark', 'Transform creative ideas into innovative business concepts and entrepreneurial ventures. Showcase startup ideas, develop business models and present solutions to real-world challenges.', {
        category: 'Management', eligibility: 'Any UG/PG students', coordinators: [faculty('Dr. B. Srinivas', '9293704159')],
      }),
    ],
  },
  ce: {
    events: [
      event(SOURCES.ce, 'ce-1', 'Bridge It', 'Build a bridge of specified dimensions using the supplied materials, such as ice-cream sticks, within the allotted time. The bridge that bears the highest load wins.', {
        category: 'Design & Build', schedule: '19 February 2027, 11:30 AM & 20 February 2027, 2:00 PM', venue: 'Transportation Lab', eligibility: 'Students from all branches', coordinators: [faculty('Dr. PSR Ravi Teja', '9959032163')],
      }),
      event(SOURCES.ce, 'ce-2', 'Seismic Table', 'Build a frame using the supplied materials, such as bamboo sticks, within the allotted time. Frames are tested on a shake table at increasing frequencies; the frame that withstands seismic loads for the longest time wins.', {
        category: 'Design & Build', schedule: '19 February 2027, 2:30 PM & 20 February 2027, 2:30 PM', venue: 'Strength of Materials Lab', eligibility: 'Students from all branches', coordinators: [faculty('Dr. K. Hanuma', '9030206395')],
      }),
      event(SOURCES.ce, 'ce-3', 'Auto CAD', 'Fastest fingers first: design a plan from the supplied line diagram according to the given specifications. The participant who finishes within the stipulated time wins.', {
        category: 'Design & Build', schedule: '20 February 2027, 11:30 AM', venue: 'CE-105', eligibility: 'Civil, Mechanical and Electrical students', coordinators: [faculty('Dr. P. K. Prasanna', '9440174488')],
      }),
      event(SOURCES.ce, 'ce-4', 'Civil Quest', 'A fun, intellectually stimulating Civil Engineering quiz testing technical knowledge, creativity and problem-solving through engaging technical challenges and healthy competition.', {
        schedule: '20 February 2027, 9:30 AM', venue: 'CE-217', eligibility: 'Civil Engineering students', coordinators: [faculty('Dr. Ch. R. V. Prasad', '9441009894')],
      }),
    ],
  },
  eee: {
    publishedContacts: [student('P. Mamatha Reddy', '9505974222'), student('T. Jawaharnadh', '9505558810')],
    events: [
      event(SOURCES.eee, 'eee-1', 'Circuit Warriors', 'Identify and correct errors in electrical circuits within the given time.', {
        eligibility: 'EEE, ECE and EIE students', awards: 'First and second prizes',
        rules: ['The event may have two rounds.', 'Identify errors and suggest or implement solutions.', 'Mobile phones and external references are not allowed.', 'Follow the given time limit.'],
        coordinators: [faculty('Dr. S. Manmadharao'), faculty('Dr. J. Vimal Kumari'), student('Shiva Naga Lakshmi', '9493998408'), student('Bhargav Srinivas Reddy', '6303969123')],
      }),
      event(SOURCES.eee, 'eee-2', 'IOT Race to Innovation', 'Develop an IoT-based solution for a real-world problem using the available resources.', {
        eligibility: 'All UG students', awards: 'First and second prizes',
        rules: ['The event has two rounds.', 'Develop a working prototype or simulation.', 'Internet use is allowed only for project development.', 'Complete the project within the given time.'],
        coordinators: [faculty('Sr. Ravindranadth Chowdary'), faculty('Dr. T. Naveen Kumar'), student('Sri Nadh Reddy', '9110704365'), student('G. Subbarao', '9014659725')],
      }),
      event(SOURCES.eee, 'eee-3', 'The Mystery Quest', 'Solve clues and riddles to reach the final treasure.', {
        eligibility: 'All UG students', awards: 'First prize only',
        rules: ['Follow the clues in sequence.', 'Do not use mobile phones or the internet unless permitted.', 'Do not damage college property or disturb other events.', 'Misconduct leads to disqualification.', 'Return all clues and treasure to the organisers.'],
        coordinators: [faculty('Dr. B. Venkateswarao'), faculty('Sri. P. Venkatesh'), student('K. Karthikeya', '9652429955'), student('M. Rudranil', '6295829551')],
      }),
      event(SOURCES.eee, 'eee-4', 'Lens & Legends', 'Capture and edit a creative video showcasing the college campus and its activities.', {
        category: 'Cultural', eligibility: 'All UG students', teamSize: 'Individual or teams of two', awards: 'First and second prizes',
        rules: ['Shoot and edit videos within the campus.', 'Video duration: 8-10 minutes.', 'Shooting and editing time: 60-90 minutes.', 'Pre-recorded footage and ready-made templates are not allowed.', 'Submit videos within the given time.'],
        coordinators: [faculty('Dr. G. Srinivasa Rao'), faculty('Dr. K. Dhananjaya Rao'), student('P. Ummarkhan', '9866049577'), student('K. Phanidra', '8179142379')],
      }),
    ],
  },
  eie: {
    events: [
      event(SOURCES.eie, 'eie-1', 'CIRCUITRIX', 'Design, simulate and troubleshoot electronic circuits using simulation software. Demonstrate circuit design skills, analytical thinking and problem-solving through simulation-based tasks.', {
        tagline: 'Circuit Design & Simulation - Think It. Design It. Solve It.', coordinators: [faculty('Mrs. Ch. Jaya Lakshmi', '7661004666')],
      }),
      event(SOURCES.eie, 'eie-2', 'REVERSE X', 'Explore the technology behind everyday gadgets and machines. Identify components, understand their functions and discover how products work through reverse engineering and analytical thinking.', {
        tagline: 'Reverse Engineering - Think Backwards. Discover Forwards.', coordinators: [faculty('Dr. M. Kranthi', '8121242816')],
      }),
      event(SOURCES.eie, 'eie-3', 'TECH RUSH', 'A fast-paced technical competition featuring quizzes, visual identification, logical puzzles, brain teasers and rapid-fire questions across multiple engineering disciplines. Test your technical knowledge, speed and accuracy.', {
        tagline: 'The Ultimate Technical Quiz - Think Fast. Answer Smart. Win Big.', coordinators: [faculty('Dr. S. Kalpana', '9550117226')],
      }),
      event(SOURCES.eie, 'eie-4', 'REEL ROULETTE', 'Turn randomly assigned themes, genres and surprise elements into an engaging original 60-second reel. Showcase creativity, storytelling and video-making skills.', {
        category: 'Cultural', tagline: 'The 60-Second Reel Competition - Pick It. Shoot It. Reel It!', coordinators: [faculty('Dr. P. Sushma Chowdary', '8885521234')],
      }),
    ],
  },
  me: {
    domain: 'Technical Knowledge, Drafting & Manufacturing',
    description: 'Mechanical Engineering competitions cover technical quizzes, AutoCAD drafting, engine assembly, impromptu speaking and lathe machining.',
    events: [
      event(SOURCES.me, 'me-1', 'Technical Quiz', 'A team quiz testing retained knowledge, academic fundamentals and awareness of the world around you.', {
        teamSize: 'Up to 3 members', rules: [
          'A filtering exam on basics and general subjects precedes the quiz.',
          'Round 1 is a pass round with three sub-rounds; each team receives three questions.',
          'Round 2 is a non-pass round with two sub-rounds.',
          'Each question in rounds 1 and 2 has a one-minute limit.',
          'Round 3 is a rapid round: one member from each team answers ten questions in two minutes.',
          'Scoring: a correct answer earns 2 marks; a wrong answer loses 1 mark. Direct questions earn 2 marks and passed questions earn 1 mark.',
        ],
      }),
      event(SOURCES.me, 'me-2', '2D Drafting (AutoCAD)', 'Draft the supplied engineering drawings in AutoCAD. Two rounds test drafting speed, accuracy and the ability to solve an on-the-spot design problem.', {
        category: 'Design & Build', teamSize: 'Individual', rules: [
          'AutoCAD is the only permitted drafting software.',
          'Round 1 tests speed and accuracy. Draw as many of the specified features of the supplied 2D engineering drawings as possible within the time limit.',
          'Qualified participants advance to round 2; its problem statement is announced at the event.',
          'Each participant is evaluated individually.',
          'Coordinators may disqualify participants for misbehaviour.',
        ],
      }),
      event(SOURCES.me, 'me-3', 'Screw It', 'Put your automobile knowledge and mechanical skills to the test by assembling the supplied engine parts.', {
        category: 'Design & Build', teamSize: 'Up to 3 members', rules: ['Assemble the supplied engine parts within 15 minutes.', 'The team completing the task in the least time wins.', 'The judge’s decision is final.'],
      }),
      event(SOURCES.me, 'me-4', 'JAM (Just A Minute)', 'Speak for sixty seconds without hesitation, repetition or deviation in this impromptu speaking challenge.', {
        category: 'Cultural', teamSize: 'Individual', rules: ['Select a topic by drawing a chit from a bowl.', 'Preparation time: 30 seconds.', 'Speaking time: exactly one minute.', 'Cover as many relevant points as possible without deviating from the topic.', 'Judging considers confidence, voice clarity, relevance, body language and eye contact.', 'The jury’s decision is final.'],
      }),
      event(SOURCES.me, 'me-5', 'Lathe War', 'Demonstrate machining skills through lathe operations such as turning, facing and tapering.', {
        category: 'Design & Build', teamSize: 'Up to 2 members', rules: ['Machine the material provided by the organisers.', 'Complete the job within 15 minutes; accuracy is also assessed.', 'The judges’ decision is final.'],
      }),
    ],
  },
};

export const OFFICIAL_CENTRAL_EVENTS: Record<string, CompetitionEvent> = {
  gatequest: event(SOURCES.ece, 'gatequest', 'GateQuest', 'Teams are locked in a room and solve puzzles to find the final key and unlock the door. The first team to solve all puzzles and unlock the room within the given time wins.', {
    tagline: 'Think Fast - Solve Smart - Unlock the Future', eligibility: 'ECE, EIE and EEE students', teamSize: '2-3 members',
    rules: ['Solve Boolean algebra, logic-gate puzzles, digital circuit design problems and truth-table challenges.', 'Each correct answer unlocks a clue leading to the next puzzle.', 'Use all clues to progress towards the final key.', 'Skipping a puzzle incurs a time penalty that affects the final time.', 'External devices, including mobile phones and calculators, are strictly prohibited.', 'Do not damage items in the room.'],
    coordinators: [student('Nirajan Kumar', '9063950454'), student('Daya Kiran', '8328470699')],
  }),
  'robo-war': event(SOURCES.me, 'robo-war', 'Robo War', 'Design a manually controlled robot capable of fighting and knocking out the opponent robot in a two-minute combat round.', {
    category: 'Robotics / Combat', tagline: 'Design, control and compete', teamSize: 'Up to 5 members; mixed-college teams permitted',
    rules: [
      'Movement: wheels only. Jumping, hopping and flying are not allowed.',
      'Dimensions: the robot must fit within 55 × 55 × 60 cm (length × breadth × height), excluding the external remote.',
      'Weight: the sheet specifies a 45 kg limit for wireless robots and a 0.6 × actual-weight calculation for robots with “no-board power supply”, excluding adaptors/remotes. Confirm the applicable weighing method with organisers before building.',
      'Wired and wireless control are allowed; off-board power supplies are permitted.',
      'For wired robots, keep the cable slack at all times, bundle all outgoing wires as one unit and use rated wires. Loose connections may lead to disqualification before the event.',
      'Wireless robots must have at least a four-frequency control circuit or two interchangeable dual-control circuits to avoid interference.',
      'Cutting an opponent’s control wire results in disqualification.',
      'Electrical power only. IC engines and pneumatics are prohibited.',
      'Onboard batteries must be sealed, immobilised-electrolyte types, such as gel cells, lithium, Ni-Cd, NiMH or dry cells.',
      'Voltage between any two points must not exceed 24 V DC at any time.',
      'Step-up and step-down transformers are not permitted.',
      'Protect battery terminals against short circuits and battery fires; failure leads to disqualification.',
      'Weapon examples include magnetic weapons, cutters, flippers, saws, lifting devices and spinning hammers, subject to the prohibitions below.',
      'Prohibited: liquid projectiles, flammable liquids, flame-based weapons, explosives and intentionally ignited or potentially ignitable solids.',
      'Prohibited: nets, traps, glue and other entanglement devices; high-power magnets and electromagnets; radio jamming, Tesla coils and other high-voltage devices; tethered and untethered projectiles.',
      'Spinning weapons are permitted only if they do not contact the arena at any point.',
      'Victory: immobilise the opponent. A robot is immobile if it cannot demonstrate at least one inch of linear movement within 30 seconds.',
      'A robot with one side of its drivetrain disabled is not counted out if it can demonstrate controlled movement.',
      'If both robots remain mobile at the end of the round, the judges decide the winner subjectively.',
      'Scoring: total points = 100 × number of attacks. A direct body-to-body hit does not count; the hit must use the weapon system.',
      'For cutters, disengage from the opponent for at least three seconds before a second attack can count.',
      'Multiple attack systems on the same motor count as only one attack.',
      'Each fight lasts two minutes. Falling or being knocked off the surface incurs a 50-point deduction.',
      'Teams may have up to five members, who need not be from the same college. The judges’ decision is final.',
    ],
  }),
};

export function applyOfficialDepartment(department: DepartmentItem): DepartmentItem {
  const official = OFFICIAL_DEPARTMENTS[department.id];
  return official ? { ...department, ...official } : department;
}
