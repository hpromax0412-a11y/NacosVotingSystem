/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Position, Aspirant, Voter } from './types';

export const INITIAL_POSITIONS: Position[] = [
  {
    id: 'pres',
    label: 'President',
    description: 'The Chief Executive Officer of the Students Association. Steers institutional policies, budget authorization, and external administration.',
  },
  {
    id: 'vp',
    label: 'Vice President',
    description: 'Assists the President. Directly oversees internal operations, departmental welfare, committee heads, and administrative cohesion.',
  },
  {
    id: 'gen_sec',
    label: 'General Secretary',
    description: 'Manages correspondence, maintains official records, takes transcripts/minutes, and coordinates high-level campus notifications.',
  },
  {
    id: 'pro',
    label: 'Public Relations Officer (P.R.O.)',
    description: 'The official voice of the union. Manages information dissemination, social announcements, broadcast channels, and event publicity.',
  }
];

export const INITIAL_ASPIRANTS: Aspirant[] = [
  // --- PRESIDENTIAL CANDIDATES (5 aspirants contesting!) ---
  {
    id: 'asp_pres_1',
    name: 'Adegoke Samuel',
    matricNo: 'FED/CS/2024/0045',
    positionId: 'pres',
    manifesto: 'Focusing on intensive technical development, I will initiate official hands-on software development bootcamps and industry internship channels for all students. No student will graduate without real-world technical projects.',
    avatarSeed: 'indigo'
  },
  {
    id: 'asp_pres_2',
    name: 'Chioma Nwachukwu',
    matricNo: 'FED/CS/2024/1102',
    positionId: 'pres',
    manifesto: 'My administration stands on absolute transparency: monthly publication of financial books, a modernized computer-science lab powered by state-of-the-art backup energy, and equal representation for female developers.',
    avatarSeed: 'teal'
  },
  {
    id: 'asp_pres_3',
    name: 'Fatima Yusuf',
    matricNo: 'FED/CS/2024/0781',
    positionId: 'pres',
    manifesto: 'To address modern industry requirements, I will coordinate with industrial advisory boards to align our curriculum with cloud technologies and modern algorithms, establishing regular technical hackathons.',
    avatarSeed: 'emerald'
  },
  {
    id: 'asp_pres_4',
    name: 'Adeleke Emmanuel',
    matricNo: 'FED/CS/2024/0512',
    positionId: 'pres',
    manifesto: 'My mission is a total revitalization of the computer and tech clubs. I will establish a competitive hardware laboratory, organize network defense games, and ensure active academic representation on all senatorial boards.',
    avatarSeed: 'violet'
  },
  {
    id: 'asp_pres_5',
    name: 'Ibrahim Musa',
    matricNo: 'FED/CS/2024/0192',
    positionId: 'pres',
    manifesto: 'We deserve stable educational resources. I plan to secure high-speed, reliable Wi-Fi, modern physical reference books for our departmental reading room, and an anonymous student academic support portal.',
    avatarSeed: 'rose'
  },

  // --- VICE PRESIDENTIAL CANDIDATES (4 aspirants contesting!) ---
  {
    id: 'asp_vp_1',
    name: 'Chinedu Okafor',
    matricNo: 'FED/EE/2024/0321',
    positionId: 'vp',
    manifesto: 'As VP, I will foster an unbreakable union of engineering and computer science students, setting up collaborative multi-disciplinary projects and a campus peer tutoring syndicate.',
    avatarSeed: 'amber'
  },
  {
    id: 'asp_vp_2',
    name: 'Amina Bello',
    matricNo: 'FED/CS/2024/0440',
    positionId: 'vp',
    manifesto: 'Welfare is my signature. I will install responsive health and academic counseling structures, department emergency grants for course materials, and a monthly student grievance town hall.',
    avatarSeed: 'sky'
  },
  {
    id: 'asp_vp_3',
    name: 'Olumide Johnson',
    matricNo: 'FED/MT/2024/0821',
    positionId: 'vp',
    manifesto: 'I will expand our industrial placement networks. I am already in chats with 4 tech companies to guarantee off-campus slots for students to complete their mandatory occupational experience.',
    avatarSeed: 'orange'
  },
  {
    id: 'asp_vp_4',
    name: 'Grace Akande',
    matricNo: 'FED/CS/2024/0615',
    positionId: 'vp',
    manifesto: 'Let’s construct a digital department. I will spearhead the integration of an interactive digital student lobby, e-bulletins, and high-frequency study materials distribution networks.',
    avatarSeed: 'fuchsia'
  },

  // --- GENERAL SECRETARY CANDIDATES (4 aspirants contesting!) ---
  {
    id: 'asp_sec_1',
    name: 'Victoria Bassey',
    matricNo: 'FED/CS/2024/1041',
    positionId: 'gen_sec',
    manifesto: 'The office of General Secretary deserves digital optimization. I will build an automatic digital archive for all student circulars, and synthesize unified departmental academic syllabi.',
    avatarSeed: 'blue'
  },
  {
    id: 'asp_sec_2',
    name: 'Tunde Bakare',
    matricNo: 'FED/QS/2024/0209',
    positionId: 'gen_sec',
    manifesto: 'Accuracy and speed are my drivers. I promise immediate post-meeting transcripts sent directly to department emails within 4 hours, and structural management of association documents.',
    avatarSeed: 'cyan'
  },
  {
    id: 'asp_sec_3',
    name: 'Joy Ehis',
    matricNo: 'FED/CS/2024/0993',
    positionId: 'gen_sec',
    manifesto: 'A vote for me is a vote for zero record clutter. All financial allocations, structural plans, and general committee minutes will be managed on a secure, public Github repository.',
    avatarSeed: 'lime'
  },
  {
    id: 'asp_sec_4',
    name: 'Marcus Gabriel',
    matricNo: 'FED/ME/2024/0550',
    positionId: 'gen_sec',
    manifesto: 'I will institute rigorous timeline management. Every department activity, academic notification, and event syllabus will be synchronized to students via localized calendar feeds.',
    avatarSeed: 'purple'
  },

  // --- P.R.O. CANDIDATES (3 aspirants contesting!) ---
  {
    id: 'asp_pro_1',
    name: 'Sandra Benson',
    matricNo: 'FED/CS/2024/0114',
    positionId: 'pro',
    manifesto: 'We need high-impact messaging. I will run a weekly department spotlight, launch an online student newsletter, and maintain an extremely active, resource-rich social feed.',
    avatarSeed: 'pink'
  },
  {
    id: 'asp_pro_2',
    name: 'Kenneth Chukwu',
    matricNo: 'FED/CS/2024/0852',
    positionId: 'pro',
    manifesto: 'I will launch the official department tech podcast, inviting guest engineers and software mentors to address industrial design problems and answer student questions in a live audio chat.',
    avatarSeed: 'violet'
  },
  {
    id: 'asp_pro_3',
    name: 'Rasheedat Umar',
    matricNo: 'FED/CS/2024/0471',
    positionId: 'pro',
    manifesto: 'Active notifications are key. I will organize direct SMS broadcasts, localized push services for critical announcements, and sleek physical bulletin designs containing curated technical links.',
    avatarSeed: 'amber'
  }
];

export const INITIAL_VOTERS: Voter[] = [
  {
    matricNo: 'FED/CS/2026/0001',
    name: 'Samuel Alao',
    passwordHash: 'password123',
    voted: false
  },
  {
    matricNo: 'FED/CS/2026/0002',
    name: 'Blessing Henshaw',
    passwordHash: 'password123',
    voted: false
  },
  {
    matricNo: 'FED/CS/2026/0003',
    name: 'Chidi Nwosu',
    passwordHash: 'password123',
    voted: false
  },
  {
    matricNo: 'FED/CS/2026/0004',
    name: 'Temilade Jacobs',
    passwordHash: 'password123',
    voted: true,
    votedAt: '2026-06-08T10:14:02Z',
    receiptId: 'VOTE-REC-A7G9-8802',
    ballot: {
      'pres': 'asp_pres_2',
      'vp': 'asp_vp_2',
      'gen_sec': 'asp_sec_1',
      'pro': 'asp_pro_3'
    }
  },
  {
    matricNo: 'FED/CS/2026/0005',
    name: 'Aisha Bello',
    passwordHash: 'password123',
    voted: false
  },
  {
    matricNo: 'FED/CS/2026/0006',
    name: 'Joseph Udoh',
    passwordHash: 'password123',
    voted: true,
    votedAt: '2026-06-08T11:45:10Z',
    receiptId: 'VOTE-REC-X8F2-3490',
    ballot: {
      'pres': 'asp_pres_1',
      'vp': 'asp_vp_1',
      'gen_sec': 'asp_sec_3',
      'pro': 'asp_pro_1'
    }
  },
  {
    matricNo: 'FED/CS/2026/0007',
    name: 'Daniel Egwu',
    passwordHash: 'password123',
    voted: false
  },
  {
    matricNo: 'FED/CS/2026/0008',
    name: 'Oluwaseun Adepoju',
    passwordHash: 'password123',
    voted: false
  }
];
