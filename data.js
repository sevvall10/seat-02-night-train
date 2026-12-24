/* ======================================================================
   SEAT 02 — narrative and evidence data
   A fictional rail mystery. All in-game copy is English.
   ====================================================================== */
window.USER02_DATA = {
  apps: {
    briefing: { id: 'briefing', title: 'Seat 02 · Notes', dockLabel: 'Notes', width: 560, height: 430, x: 190, y: 32 },
    mail: { id: 'mail', title: 'Messages', dockLabel: 'Messages', width: 680, height: 470, x: 150, y: 34 },
    photos: { id: 'photos', title: 'Camera Roll', dockLabel: 'Photos', width: 1180, height: 710, x: 22, y: 12 },
    files: { id: 'files', title: 'Passenger Logs', dockLabel: 'Records', width: 760, height: 560, x: 140, y: 24 },
    caseboard: { id: 'caseboard', title: 'Timeline', dockLabel: 'Timeline', width: 900, height: 620, x: 65, y: 12 },
    terminal: { id: 'terminal', title: 'Original Log', dockLabel: 'Original Log', width: 760, height: 560, x: 130, y: 22 }
  },

  emails: [
    {
      id: 'mail_elias', from: 'Elias Vale <e.vale@nightline.local>', senderShort: 'Elias Vale', to: 'Nora Vale <user_02@nightline.local>', time: '22:51', subject: 'If you made it to Seat 02', unreadDefault: true,
      body: [
        'Nora,',
        'Clara was my sister. I left the laptop in 02. The torn ticket in the coat is the login. Use that date, not the one you bought tonight.',
        'Viktor recognised me at Northgate. He put me off at the last stop before the doors shut. I couldnt get back on.',
        'The original log is still here. Dont let him close it again.',
        '— Elias'
      ]
    },
    {
      id: 'mail_viktor_1', from: 'Viktor Hall <v.hall@nightline.local>', senderShort: 'V. Hall', to: 'USER_02', time: '23:12', subject: 'You are in the wrong seat', unreadDefault: true,
      body: [
        'Nora,',
        'That machine is not yours. Close it and stay in 02.',
        'You said you heard nothing last year. Keep it that way.',
        '— V. Hall, Chief Conductor'
      ]
    },
    {
      id: 'mail_viktor_2', from: 'Viktor Hall <v.hall@nightline.local>', senderShort: 'V. Hall', to: 'USER_02', time: '23:19', subject: 'The old stop', unreadDefault: true,
      body: [
        'The train did not stop at Halewick. You know what the log says.',
        'Elias should of stayed at Northgate. Dont make the same mistake.'
      ]
    },
    {
      id: 'mail_dispatch', from: 'Nightline Dispatch <dispatch@nightline.local>', senderShort: 'Dispatch', to: 'Car 04', time: '00:00', subject: 'Halewick pass-through · archived', unreadDefault: false,
      body: [
        'SERVICE 407 · 25 DEC 2025',
        '00:00 — Halewick signal passed. No platform dwell recorded.',
        'Doors remained locked. No passenger exchange logged.'
      ],
      attachment: { name: 'dispatch_copy_241225.log', desc: 'Archived dispatch copy · Opens in Records', openApp: 'files', folder: 'documents', fileId: 'official_report' }
    },
    {
      id: 'mail_viktor_3', from: 'Viktor Hall <v.hall@nightline.local>', senderShort: 'V. Hall', to: 'USER_02', time: '23:36', subject: 'Put the photographs away', unreadDefault: true,
      body: [
        'You always were bad at leaving things alone.',
        'There is no Clara on this train. There is no report. Go back to sleep.',
        'I am in Car 05. Do not make me come down there.'
      ]
    }
  ],

  photoClaims: [
    {
      id: 'claim_after_midnight', code: '00:17',
      statement: 'Log says Clara got off at Halewick at 00:00.',
      instruction: 'Check the passenger by the window.',
      requiredEvidence: 'ev_clara_reflection',
      resolvedSummary: 'Clara is still on board at 00:17.'
    },
    {
      id: 'claim_carriage', code: 'Car 04',
      statement: 'Check which carriage this photo was taken in.',
      instruction: 'Check the seat headrest and rain window.',
      requiredEvidence: 'ev_sleeper_context',
      resolvedSummary: 'Same sleeper bay as Car 04.'
    }
  ],

  photos: [
    {
      id: 'photo_clara_window', filename: 'CLARA_0017.jpg', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Train_window_person_reading_(Unsplash).jpg',
      timestamp: '25 DEC 2025 · 00:17', caption: 'A passenger remains by the sleeper window after the Halewick entry. The frame was recovered from Elias’s camera roll.',
      exif: { DATE: '25 DEC 2025 · 00:17', LOCATION: 'NIGHT EXPRESS 407 · CAR 04', CAMERA: 'ELIAS VALE · POCKET CAM', FRAME: '0017' },
      targets: [
        { id: 'ev_clara_reflection', label: 'Passenger behind the glass', claimId: 'claim_after_midnight', x: 52, y: 15, w: 28, h: 66, detail: 'A passenger is still seated inside the sleeper carriage. The camera clock reads 00:17 — seventeen minutes after the official log says Clara got off at Halewick.' },
        { id: 'ev_sleeper_context', label: 'Headrest and rain window', claimId: 'claim_carriage', x: 18, y: 36, w: 42, h: 45, detail: 'The upholstered headrest and rain-streaked window match the sleeper bay in the Car 04 roster. This is an interior frame, not a platform photograph.' }
      ]
    },
    {
      id: 'photo_nora_platform', filename: 'NORA_2308.jpg', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Person%27s_back_Glasgow_station_(Unsplash_Nw3LE012unw).jpg',
      timestamp: '24 DEC 2026 · 23:08', caption: 'A station camera frame from the minute Nora boarded. The camera is behind the passenger.',
      exif: { DATE: '24 DEC 2026 · 23:08', LOCATION: 'CENTRAL RAIL HUB · PLATFORM 4', CAMERA: 'PLATFORM CCTV 04', FRAME: 'LAST IMAGE' },
      requires: 'vaultDecrypted', requiresTrain: 'foundNoraStatement',
      targets: [
        { id: 'ev_nora_back', label: 'Passenger seen from behind', claimId: null, x: 27, y: 18, w: 47, h: 68, detail: 'The last frame shows the passenger from behind, facing the train. The time matches Nora’s last-minute ticket. Whoever took it was standing close.' }
      ]
    }
  ],

  snapshotDiff: {
    beforeTime: '25 DEC 2025 · 00:21 · ORIGINAL CARBON SHEET',
    afterTime: '25 DEC 2025 · 00:31 · OFFICIAL PASSENGER RECORD (CLEAN COPY)',
    rows: [
      { label: 'SERVICE', before: 'NIGHT EXPRESS 407 · CAR 04', after: 'NIGHT EXPRESS 407 · CAR 04', changed: false },
      { label: 'Halewick · 00:00', before: 'PASSED THROUGH · NO STOP (DOORS LOCKED)', after: 'PLATFORM STOP · DOORS OPENED', changed: true },
      { label: 'CLARA VALE · SEAT 02', before: 'STILL ABOARD · COLLAPSE 00:16 · PHOTO 00:17', after: 'ALIGHTED AT HALEWICK · 00:00', changed: true },
      { label: 'ASSISTANCE REQUEST · 00:18', before: 'CALL RECEIVED · CAR 04', after: 'NO INCIDENT REPORTED', changed: true },
      { label: 'SIGNATURE', before: 'VIKTOR HALL (V. HALL) · CHIEF CONDUCTOR', after: 'VIKTOR HALL (V. HALL) · CLEAN COPY 00:31', changed: false }
    ]
  },

  forensicChart: {
    labels: ['Doors opened', 'Clara aboard', 'Call recorded', 'Clara alighted'],
    rawDuplicate: [0, 1, 1, 0],
    officialCopy: [1, 0, 0, 1]
  },

  timelineEvents: [
    { id: 'ev_t1_boarded', order: 0, time: '23:48', source: 'CAR 04 ROSTER', title: 'Clara boards Car 04 · Seat 02', detail: 'Clara Vale checks into Compartment 11, Seat 02. Nora is in the adjacent compartment.', requires: 'photoAuditComplete' },
    { id: 'ev_t2_passed', order: 1, time: '00:00', source: 'DISPATCH · HALEWICK', title: 'The train passes Halewick without stopping', detail: 'The dispatch copy records a pass-through. No doors opened at midnight.', requires: 'diffTagged' },
    { id: 'ev_t3_collapse', order: 2, time: '00:16', source: 'ELIAS’S DUPLICATE · 00:21', title: 'Clara collapses in Compartment 11', detail: 'The 00:21 carbon duplicate records Clara’s collapse at 00:16. Viktor does not stop the train.', requires: 'diffTagged' },
    { id: 'ev_t3_photo', order: 3, time: '00:17', source: 'CAMERA ROLL · FRAME 0017', title: 'Clara is still aboard after midnight', detail: 'Frame 0017 shows Clara inside the sleeper carriage seventeen minutes after the logged stop.', requires: 'photoAuditComplete' },
    { id: 'ev_t5_edit', order: 4, time: '00:31', source: 'OFFICIAL PASSENGER RECORD · VIKTOR HALL', title: 'Viktor Hall alters the official passenger record', detail: 'The clean copy turns the Halewick pass-through into a stop and falsely marks Clara as having alighted at midnight.', requires: 'diffTagged' },
    { id: 'ev_t4_statement', order: 5, time: '07:10', source: 'STATEMENT 14-B · NORA VALE', title: 'Nora tells police: “I heard nothing.”', detail: 'Signed the next morning. The official file closes without questioning Viktor’s log.', requires: 'diffTagged' }
  ],

  deltaChoices: [
    { id: 'delta_halewick', label: 'Halewick · PASS-THROUGH → PLATFORM STOP' },
    { id: 'delta_passenger', label: 'Clara Vale · ON BOARD → ALIGHTED' },
    { id: 'delta_medical', label: 'Medical call · RECEIVED → NO INCIDENT' }
  ],

  endings: {
    police: {
      code: 'ENDING 1 / 3', tag: 'THE RECORD REOPENED', title: 'A Statement Corrected',
      headline: 'NIGHTLINE POLICE · EVIDENCE RECEIVED · 00:42',
      visualType: 'photo',
      visualSrc: 'https://commons.wikimedia.org/wiki/Special:FilePath/Train_window_person_reading_(Unsplash).jpg',
      visualCaption: '25 DEC 2025 · 00:17 — Submitted with corrected witness statement 14-B.',
      finalLine: '“I heard her. I was afraid.”',
      paragraphs: [
        'Nora hands over the original carbon sheet, the 00:17 photograph, and her 2025 statement — admitting she lied about hearing nothing. She knows she will answer for that silence.',
        'At the terminus, officers take Chief Conductor Viktor Hall off the train. The inquiry into Clara’s disappearance reopens, and the search for Elias moves to Northgate.'
      ]
    },
    journalist: {
      code: 'ENDING 2 / 3', tag: 'THE STORY GOES PUBLIC', title: 'The Last Passenger',
      headline: 'MORNING EDITION · CLARA VALE NEVER GOT OFF AT HALEWICK',
      visualType: 'photo',
      visualSrc: 'https://commons.wikimedia.org/wiki/Special:FilePath/Person%27s_back_Glasgow_station_(Unsplash_Nw3LE012unw).jpg',
      visualCaption: '24 DEC 2026 · 23:08 — Printed beside Nora Vale’s 2025 police statement.',
      finalLine: 'The truth is out. So is Nora’s name.',
      paragraphs: [
        'The journalist publishes the original carbon sheet beside the 00:17 photograph — and Nora’s own false statement beside them. Viktor can no longer bury the night, and neither can Nora.',
        'Before the train reaches the coast, Viktor leaves the cab and disappears into the terminus crowd. The photograph of Nora from behind runs under the headline.'
      ]
    },
    delete: {
      code: 'ENDING 3 / 3', tag: 'THE SILENCE CONTINUES', title: 'No Witness',
      headline: 'LOCAL CACHE CLEARED · ORIGINAL RECORD DESTROYED',
      visualType: 'message',
      visualCaption: 'INCOMING MESSAGE · VIKTOR HALL · 00:44',
      finalLine: '“Good. You never heard anything.”',
      paragraphs: [
        'Nora deletes the carbon sheet scan, the 00:17 photograph, and the last image from Platform 4. No one will ever question her 2025 statement.',
        'At the terminus the doors slide open. Nora steps out into the rain while Clara’s disappearance remains officially closed.'
      ]
    }
  }
};
