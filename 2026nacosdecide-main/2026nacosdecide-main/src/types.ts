/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Aspirant {
  id: string;
  name: string;
  matricNo: string;
  positionId: string;
  manifesto: string;
  avatarSeed: string; // Used to generate or display uniform customizable avatars
  imageUrl?: string; // Optional custom representative uploaded picture (Base64 or url)
}

export interface Voter {
  matricNo: string;
  name: string;
  passwordHash: string; // Simple plain-text or simulated hash for demo
  voted: boolean;
  votedAt?: string;
  receiptId?: string;
  ballot?: Record<string, string>; // positionId -> aspirantId
}

export interface Position {
  id: string;
  label: string;
  description: string;
}

export interface ElectionStats {
  totalVoters: number;
  totalVotesCast: number;
  turnoutPercentage: number;
}
