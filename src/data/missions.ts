export type MissionId = 'boba' | 'arcade' | 'esports' | 'server' | 'ai' | 'hq';

export type ArtifactKind =
  | 'promo-form'
  | 'asset-pack'
  | 'contract-xray'
  | 'json-leak'
  | 'ai-citation'
  | 'rule-builder';

export interface MissionChoice {
  id: string;
  keyLabel: string;
  label: string;
  correct: boolean;
  wrongHeadline?: string;
  wrongFeedback?: string;
}

export interface RuleOption {
  id: string;
  label: string;
}

export interface MissionData {
  id: MissionId;
  order: number;
  stationName: string;
  shortName: string;
  npcName: string;
  topic: string;
  badgeName: string;
  badgeIcon: string;
  crisis: string;
  artifactKind: ArtifactKind;
  artifactTitle: string;
  scanButtonLabel: string;
  scanInsightTitle: string;
  scanInsight: string;
  successHeadline: string;
  successFeedback: string;
  takeaway: string;
  choices?: MissionChoice[];
  ruleBuilder?: {
    whenText: string;
    ifOptions: RuleOption[];
    thenOptions: RuleOption[];
    correctIf: string;
    correctThen: string;
    wrongByCombo: (ifId: string, thenId: string) => { headline: string; feedback: string };
  };
}

export const MISSIONS: MissionData[] = [
  {
    id: 'boba',
    order: 1,
    stationName: 'BobaDrop Kiosk',
    shortName: 'BobaDrop',
    npcName: 'Barista Mei',
    topic: 'PDPA · Data Privacy',
    badgeName: 'PDPA Guardian',
    badgeIcon: '🧋',
    crisis: 'Free Brown Sugar Boba! Just key in your full NRIC number on this promo form!',
    artifactKind: 'promo-form',
    artifactTitle: 'BOBADROP FREEBIE SIGNUP',
    scanButtonLabel: 'Scan with LegalTech',
    scanInsightTitle: 'PDPA Alert Detected',
    scanInsight: 'Shops cannot collect full NRIC numbers just for freebies or promo signups under Singapore PDPA.',
    successHeadline: 'NRIC Blocked!',
    successFeedback: 'BobaDrop switched to phone/email only—customers get free boba and their ID stays safe.',
    takeaway: 'Collect only the minimum personal data you truly need (PDPA).',
    choices: [
      {
        id: 'allow',
        keyLabel: 'A',
        label: 'Allow NRIC collection',
        correct: false,
        wrongHeadline: 'PDPC Fined BobaDrop $10,000!',
        wrongFeedback: 'That free boba just got very expensive. Promo forms do not need national ID numbers.',
      },
      {
        id: 'block',
        keyLabel: 'B',
        label: 'Block NRIC — collect phone or email instead',
        correct: true,
      },
      {
        id: 'passport',
        keyLabel: 'C',
        label: 'Ask for passport number too',
        correct: false,
        wrongHeadline: 'Double Breach!',
        wrongFeedback: 'National IDs and passports are strictly restricted under PDPA guidelines too.',
      },
    ],
  },
  {
    id: 'arcade',
    order: 2,
    stationName: 'PixelForge Arcade',
    shortName: 'PixelForge',
    npcName: 'Dev Kai',
    topic: 'Copyright & IP',
    badgeName: 'IP Defender',
    badgeIcon: '🎮',
    crisis: 'Launching my indie game in 5 minutes! Grabbed these cool anime sprites off Google Images!',
    artifactKind: 'asset-pack',
    artifactTitle: 'GAME ASSET BUNDLE v1.0',
    scanButtonLabel: 'Run IP Checker',
    scanInsightTitle: 'Copyright Risk Flagged',
    scanInsight: 'Copying art from online without permission is copyright infringement—even for indie or student games.',
    successHeadline: 'Clean Launch!',
    successFeedback: 'Kai swapped in licensed CC0 sprites and launched legally with zero takedown drama.',
    takeaway: 'Always check licences or create original assets before publishing.',
    choices: [
      {
        id: 'credit',
        keyLabel: 'A',
        label: 'Ship it — credit the artist in tiny text',
        correct: false,
        wrongHeadline: 'DMCA Takedown!',
        wrongFeedback: 'Giving credit does not replace permission. PixelForge got delisted from the app store!',
      },
      {
        id: 'swap',
        keyLabel: 'B',
        label: 'Swap in original or CC0 licensed sprites',
        correct: true,
      },
      {
        id: 'flip',
        keyLabel: 'C',
        label: 'Flip the sprite horizontally to hide it',
        correct: false,
        wrongHeadline: 'Still Infringing!',
        wrongFeedback: 'Lawyers spotted the mirrored character in 10 seconds. Mirroring never beats copyright.',
      },
    ],
  },
  {
    id: 'esports',
    order: 3,
    stationName: 'SG Esports Booth',
    shortName: 'Esports Booth',
    npcName: 'Promoter Vance',
    topic: 'Contracts & ToS',
    badgeName: 'Contract X-Ray',
    badgeIcon: '📜',
    crisis: 'Sign this quick esports waiver to join! Totally standard stuff—just tap Agree!',
    artifactKind: 'contract-xray',
    artifactTitle: 'TOURNAMENT WAIVER (ToS)',
    scanButtonLabel: 'Run X-Ray Scanner',
    scanInsightTitle: 'Hidden ToS Trap Found',
    scanInsight: 'Clause 3 gives away your face, clips and likeness forever with $0 pay. Always scan fine print!',
    successHeadline: 'Fair Deal Locked!',
    successFeedback: 'Vance agreed to event-only highlights. You compete fairly and keep your own likeness rights.',
    takeaway: 'LegalTech contract scanners expose unfair clauses in seconds.',
    choices: [
      {
        id: 'agree',
        keyLabel: 'A',
        label: 'Tap "I AGREE" anyway',
        correct: false,
        wrongHeadline: 'Billboard Surprise!',
        wrongFeedback: 'Congrats—your face is now selling foot cream across Singapore for $0.',
      },
      {
        id: 'replace',
        keyLabel: 'B',
        label: 'Reject trap & swap for event-only clip license',
        correct: true,
      },
      {
        id: 'argue',
        keyLabel: 'C',
        label: 'Sign now and argue later',
        correct: false,
        wrongHeadline: 'Legally Bound!',
        wrongFeedback: 'Signed contracts still bind you even when you skipped reading the fine print.',
      },
    ],
  },
  {
    id: 'server',
    order: 4,
    stationName: 'KopiGo Server Room',
    shortName: 'KopiGo Server',
    npcName: 'SysAdmin Priya',
    topic: 'Cybercrime & Breach',
    badgeName: 'Breach Responder',
    badgeIcon: '🛡️',
    crisis: 'Hacker dumped our KopiGo customer database! Check what leaked and make the legal call!',
    artifactKind: 'json-leak',
    artifactTitle: 'EXPOSED_DB_DUMP.json',
    scanButtonLabel: 'Scan Leaked Fields',
    scanInsightTitle: 'Mandatory Breach Notice',
    scanInsight: 'Exposed NRICs and passwords mean a notifiable breach—report to PDPC within 3 days and alert users.',
    successHeadline: 'Breach Contained!',
    successFeedback: 'Leak patched, PDPC notified on time, and customers prompted to reset passwords immediately.',
    takeaway: 'Never cover up a breach—contain, report to PDPC (≤ 3 days), and warn users.',
    choices: [
      {
        id: 'hide',
        keyLabel: 'A',
        label: 'Delete logs and hope nobody notices',
        correct: false,
        wrongHeadline: 'Cover-Up Backfired!',
        wrongFeedback: 'Hiding a breach multiplies PDPC penalties and destroys customer trust forever.',
      },
      {
        id: 'notify',
        keyLabel: 'B',
        label: 'Patch leak, notify PDPC (≤ 3 days) & alert users',
        correct: true,
      },
      {
        id: 'meme',
        keyLabel: 'C',
        label: 'Post an apology meme on Instagram only',
        correct: false,
        wrongHeadline: 'Nice Meme, Big Fine!',
        wrongFeedback: 'Social media jokes do not satisfy PDPC mandatory breach notification rules.',
      },
    ],
  },
  {
    id: 'ai',
    order: 5,
    stationName: 'LexiBot AI Desk',
    shortName: 'LexiBot Desk',
    npcName: 'LexiBot v2',
    topic: 'AI & Law',
    badgeName: 'AI Auditor',
    badgeIcon: '🤖',
    crisis: 'I drafted your legal defence citing the "Singapore Cyber-Boba Act 2099"! Ready to file?',
    artifactKind: 'ai-citation',
    artifactTitle: 'LEXIBOT DRAFT MEMO',
    scanButtonLabel: 'Verify AI Citations',
    scanInsightTitle: 'AI Hallucination Caught',
    scanInsight: 'Legal AI can invent fake laws with total confidence. Humans must verify every citation before filing.',
    successHeadline: 'Hallucination Stopped!',
    successFeedback: 'LexiBot learned its lesson. Only real, verified Singapore statutes made it into the draft.',
    takeaway: 'Use AI as a co-pilot—always verify legal citations with real sources.',
    choices: [
      {
        id: 'file',
        keyLabel: 'A',
        label: 'File it — the AI sounds super confident!',
        correct: false,
        wrongHeadline: 'Sanctioned in Court!',
        wrongFeedback: 'The judge spotted the fake "Cyber-Boba Act 2099" instantly. Costly AI hallucination!',
      },
      {
        id: 'verify',
        keyLabel: 'B',
        label: 'Flag fake statute & verify real Singapore laws',
        correct: true,
      },
      {
        id: 'ban',
        keyLabel: 'C',
        label: 'Ban all AI tools permanently',
        correct: false,
        wrongHeadline: 'Missed Opportunity!',
        wrongFeedback: 'Legal AI saves massive time—as long as trained humans check its work.',
      },
    ],
  },
  {
    id: 'hq',
    order: 6,
    stationName: 'CLW HQ Terminal',
    shortName: 'CLW HQ',
    npcName: 'Prof. Tan',
    topic: 'LegalTech Automation',
    badgeName: 'Auto-Comply Pro',
    badgeIcon: '⚡',
    crisis: 'Final step! Wire an automated LegalTech compliance rule to protect the whole street!',
    artifactKind: 'rule-builder',
    artifactTitle: 'AUTO-COMPLY RULE ENGINE',
    scanButtonLabel: 'Scan System Threat',
    scanInsightTitle: 'Automation Blueprint',
    scanInsight: 'Build compliance into code: detect restricted NRIC patterns automatically, then mask and block them.',
    successHeadline: 'Street Protected!',
    successFeedback: 'Your automated rule shield is LIVE across NP LegalTech Street! No more accidental NRIC leaks.',
    takeaway: 'Computing + Law means turning legal rules into automated software safeguards.',
    ruleBuilder: {
      whenText: 'App receives form data',
      ifOptions: [
        { id: 'nric', label: 'Contains NRIC' },
        { id: 'kopi', label: 'Orders Iced Kopi' },
        { id: 'dark', label: 'Uses Dark Mode' },
      ],
      thenOptions: [
        { id: 'mask', label: 'Mask & Block' },
        { id: 'public', label: 'Post Publicly' },
        { id: 'ignore', label: 'Ignore & Save' },
      ],
      correctIf: 'nric',
      correctThen: 'mask',
      wrongByCombo: (ifId: string, thenId: string) => {
        if (thenId === 'public') {
          return {
            headline: 'Data Disaster!',
            feedback: 'Posting form data publicly turns a tiny bug into a viral PDPA nightmare. Try Mask & Block!',
          };
        }
        if (ifId === 'kopi' && thenId === 'mask') {
          return {
            headline: 'Kopi Crisis!',
            feedback: 'Oops—you just blocked everyone’s iced kopi orders! Target NRIC patterns instead.',
          };
        }
        if (ifId === 'dark' && thenId === 'mask') {
          return {
            headline: 'Dark Mode Outlawed!',
            feedback: 'Dark mode isn’t illegal! Check for restricted NRIC data instead.',
          };
        }
        return {
          headline: 'Rule Too Weak!',
          feedback: 'Ignoring the form lets illegal NRICs sneak right through. Pair Contains NRIC with Mask & Block!',
        };
      },
    },
  },
];

export const MISSION_MAP: Record<MissionId, MissionData> = Object.fromEntries(
  MISSIONS.map((m) => [m.id, m]),
) as Record<MissionId, MissionData>;
