export type NodeType = 'input' | 'hidden' | 'output' | 'attention' | 'generative';
export type Tool = 'select' | 'connect' | 'dropout' | 'place_attention' | 'place_generative' | 'place_input' | 'place_output' | 'place_hidden';
export type GamePhase = 'playing' | 'upgrading' | 'epoch_end';

export interface GameNode {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  stress: number;         // 0..1
  frozenProgress: number; // 0..1
  frozen: boolean;
  broken: boolean;        // Permanently broken until repaired
  queue: number;
  capacity: number;
  bloomLevel: number;     // for output nodes, 0..1
  label: string;
}

export interface GameConnection {
  id: string;
  from: string;
  to: string;
  load: number; // 0..1 — visual load
}

export interface GamePacket {
  id: string;
  connId: string;
  progress: number; // 0..1
  x: number;
  y: number;
}

export interface UpgradeOption {
  id: string;
  name: string;
  nameRu: string;
  description: string;
  icon: string;
  color: string;
  type: 'speed' | 'capacity' | 'dropout_clear' | 'add_attention' | 'add_generative' | 'bandwidth' | 'add_input' | 'add_output' | 'add_hidden' | 'repair_nodes';
}

export interface GameState {
  nodes: GameNode[];
  connections: GameConnection[];
  packets: GamePacket[];
  score: number;
  epoch: number;
  epochProgress: number; // 0..100
  phase: GamePhase;
  selectedTool: Tool;
  connectFrom: string | null;
  selectedId: string | null;
  viewOffsetX: number;
  viewOffsetY: number;
  viewScale: number; // Zoom scale, default 1.0
  frozenCount: number;
  packetsProcessed: number;
  upgradeCount: number;
  upgradePoints: number;        // Total points earned
  upgradePurchases: Record<string, number>; // Track purchases per upgrade type
  upgradeChoices: UpgradeOption[]; // Current 3 slots for upgrades
  paused: boolean;
  continueNetwork: boolean;     // true if player didn't overload
  message: string | null;
  packetSpeed: number; // multiplier
  inventory: Record<NodeType, number>; // New: accumulated nodes from upgrades
  pendingNodeType: NodeType | null; // Keep for immediate placement if needed
  tutorialStep: number;
  tutorialCompleted: boolean;
  tutorialMessage: string | null;
}
