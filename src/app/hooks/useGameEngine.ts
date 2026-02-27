import { useState, useEffect, useCallback, useRef } from 'react';
import {
  GameNode, GameConnection, GamePacket, GameState,
  NodeType, Tool, UpgradeOption
} from '../types/game';
import { audioManager } from './GenerativeAudio';

// ── Tutorial messages ─────────────────────────────────────────────────────────
export const TUTORIAL_STEPS = [
  { step: 0, message: 'Добро пожаловать в Latent Flow! Нажмите "Синапс" (2) чтобы соединить узлы.', tool: 'connect' as Tool },
  { step: 1, message: 'Отлично! Теперь соедините Входной узел (ВХ) со Скрытым слоем (С1).', tool: 'connect' as Tool },
  { step: 2, message: 'Соедините все входные узлы с хотя бы одним скрытым слоем.', tool: 'connect' as Tool },
  { step: 3, message: 'Теперь соедините скрытые слои с Выходными узлами (ВЫХ).', tool: 'connect' as Tool },
  { step: 4, message: 'Пакеты данных начали течь! Наблюдайте за потоком.', tool: 'select' as Tool },
  { step: 5, message: 'Узлы могут перегружаться. Следите за индикаторами очереди.', tool: 'select' as Tool },
  { step: 6, message: 'Используйте Дропаут (3) для удаления проблемных узлов.', tool: 'dropout' as Tool },
  { step: 7, message: 'Вы можете размещать новые узлы в любом месте холста!', tool: 'place_attention' as Tool },
  { step: 8, message: 'Обучение завершено! Стройте свою нейросеть свободно.', tool: 'select' as Tool, complete: true },
];

// ── Bezier helpers ────────────────────────────────────────────────────────────
export function getBezierPath(
  from: { x: number; y: number },
  to: { x: number; y: number }
): string {
  const dx = to.x - from.x;
  const cp1x = from.x + dx * 0.5;
  const cp2x = to.x - dx * 0.5;
  return `M ${from.x} ${from.y} C ${cp1x} ${from.y} ${cp2x} ${to.y} ${to.x} ${to.y}`;
}

export function getBezierPoint(
  t: number,
  from: { x: number; y: number },
  to: { x: number; y: number }
): { x: number; y: number } {
  const dx = to.x - from.x;
  const cp1 = { x: from.x + dx * 0.5, y: from.y };
  const cp2 = { x: to.x - dx * 0.5, y: to.y };
  const mt = 1 - t;
  return {
    x: mt * mt * mt * from.x + 3 * mt * mt * t * cp1.x + 3 * mt * t * t * cp2.x + t * t * t * to.x,
    y: mt * mt * mt * from.y + 3 * mt * mt * t * cp1.y + 3 * mt * t * t * cp2.y + t * t * t * to.y,
  };
}

// ── Initial world state ───────────────────────────────────────────────────────
const makeNode = (
  id: string, type: NodeType, x: number, y: number,
  label: string, capacity = 5
): GameNode => ({
  id, type, x, y, label, capacity,
  stress: 0, frozenProgress: 0, frozen: false, broken: false,
  queue: 0, bloomLevel: 0,
});

export const WORLD_W = 1050;
export const WORLD_H = 700;

const INIT_NODES: GameNode[] = [
  makeNode('i1', 'input', 150, 200, 'ВХ-1'),
  makeNode('h1', 'hidden', 400, 350, 'С1-А'),
  makeNode('o1', 'output', 650, 500, 'ВЫХ-1', 999),
];

const makeConn = (id: string, from: string, to: string): GameConnection => ({ id, from, to, load: 0 });
const INIT_CONNS: GameConnection[] = [];

// ── Upgrade pool ──────────────────────────────────────────────────────────────
export const ALL_UPGRADES: UpgradeOption[] = [
  {
    id: 'speed', name: 'Synaptic Boost', nameRu: 'Синаптический Бустер',
    description: 'Скорость пакетов данных увеличивается на 40%. Информация течёт быстрее.',
    icon: '⚡', color: '#fbbf24', type: 'speed',
  },
  {
    id: 'capacity', name: 'Buffer Expansion', nameRu: 'Расширение Буфера',
    description: 'Вместимость всех скрытых узлов +3. Меньше заторов, больше потока.',
    icon: '🔮', color: '#818cf8', type: 'capacity',
  },
  {
    id: 'dropout_clear', name: 'Dropout Cleanse', nameRu: 'Очистка Шума',
    description: 'Очереди 3-х самых перегруженных узлов сбрасываются. Чистое пространство.',
    icon: '❄️', color: '#06b6d4', type: 'dropout_clear',
  },
  {
    id: 'add_attention', name: 'Attention Layer', nameRu: 'Слой Внимания',
    description: 'Новый Узел Внимания добавляется в сеть. Умный балансировщик нагрузки.',
    icon: '👁', color: '#fbbf24', type: 'add_attention',
  },
  {
    id: 'add_generative', name: 'Generative Node', nameRu: 'Генеративный Узел',
    description: 'Новый Генеративный Узел автоматически расширит архитектуру сети.',
    icon: '✨', color: '#34d399', type: 'add_generative',
  },
  {
    id: 'add_input', name: 'Input Node', nameRu: 'Входной Узел',
    description: 'Новый Входной узел добавляется в сеть. Больше источников данных.',
    icon: '⊕', color: '#0ea5e9', type: 'add_input',
  },
  {
    id: 'add_output', name: 'Output Node', nameRu: 'Выходной Узел',
    description: 'Новый Выходной узел добавляется в сеть. Больше целей для обработки.',
    icon: '⊗', color: '#ec4899', type: 'add_output',
  },
  {
    id: 'add_hidden', name: 'Hidden Layer', nameRu: 'Скрытый Слой',
    description: 'Новый Скрытый слой добавляется в сеть. Увеличивает глубину архитектуры.',
    icon: '◉', color: '#818cf8', type: 'add_hidden',
  },
  {
    id: 'bandwidth', name: 'Gradient Opt.', nameRu: 'Оптимизация Градиента',
    description: 'Все соединения теперь авто-балансируются. Синапсы становятся умнее.',
    icon: '🌿', color: '#34d399', type: 'bandwidth',
  },
  {
    id: 'repair_nodes', name: 'Repair Protocol', nameRu: 'Протокол Восстановления',
    description: 'Все сломанные узлы восстанавливаются. Цифровой мороз отступает.',
    icon: '🔧', color: '#10b981', type: 'repair_nodes',
  },
];

const INITIAL_STATE: GameState = {
  nodes: INIT_NODES,
  connections: INIT_CONNS,
  packets: [],
  score: 0,
  epoch: 1,
  epochProgress: 0,
  phase: 'playing',
  selectedTool: 'select',
  connectFrom: null,
  selectedId: null,
  viewOffsetX: 0,
  viewOffsetY: 0,
  viewScale: 1,
  frozenCount: 0,
  packetsProcessed: 0,
  upgradeCount: 0,
  upgradePoints: 0,
  upgradePurchases: {},
  upgradeChoices: ALL_UPGRADES.sort(() => Math.random() - 0.5).slice(0, 3),
  paused: false,
  continueNetwork: false,
  message: null,
  packetSpeed: 1,
  inventory: {
    input: 2,
    hidden: 3,
    output: 1,
    attention: 1,
    generative: 0,
  },
  pendingNodeType: null,
  tutorialStep: 0,
  tutorialCompleted: false,
  tutorialMessage: TUTORIAL_STEPS[0].message,
};

let _packetId = 0;
const genPacketId = () => `p${_packetId++}`;
let _nodeId = 100;
const genNodeId = () => `n${_nodeId++}`;
let _connId = 100;
const genConnId = () => `e${_connId++}`;

// ── Node Limits by Epoch ──────────────────────────────────────────────────────
const getNodeLimits = (epoch: number) => ({
  input: 3 + epoch,
  hidden: 6 + epoch * 2,
  output: 2 + Math.floor(epoch / 2),
  attention: Math.floor(epoch / 2),
  generative: Math.floor(epoch / 3),
});

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useGameEngine() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const tickRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Game loop ──
  const gameTick = useCallback(() => {
    setState(prev => {
      if (prev.phase !== 'playing' || prev.paused) return prev;

      const tick = tickRef.current++;
      const nodes = prev.nodes.map(n => ({ ...n }));
      const conns = prev.connections.map(c => ({ ...c }));
      let packets = prev.packets.map(p => ({ ...p }));
      let score = prev.score;
      let packetsProcessed = prev.packetsProcessed;
      let epochProgress = Math.min(100, prev.epochProgress + 0.012);

      // ── Input nodes generate packets - PROGRESSIVE DIFFICULTY
      let upgradePoints = prev.upgradePoints;

      const nodeMap = new Map(nodes.map(n => [n.id, n]));
      const connsByFrom = new Map<string, GameConnection[]>();
      conns.forEach(c => {
        if (!connsByFrom.has(c.from)) connsByFrom.set(c.from, []);
        connsByFrom.get(c.from)!.push(c);
      });

      const newPackets: GamePacket[] = [];

      // 1. Input nodes generate packets - PROGRESSIVE DIFFICULTY
      // Packet generation rate increases with epoch and time
      const baseInterval = Math.max(3, 10 - prev.epoch * 1.5);
      const difficultyMultiplier = 1 + (prev.epochProgress / 100) * 0.8;
      const currentInterval = Math.max(1, Math.floor(baseInterval / difficultyMultiplier));

      nodes.filter(n => n.type === 'input' && !n.frozen && !n.broken).forEach((node, idx) => {
        const phase = idx;
        if (tick % currentInterval === phase % currentInterval) {
          const outConns = connsByFrom.get(node.id) || [];
          if (outConns.length > 0) {
            const conn = outConns[Math.floor(Math.random() * outConns.length)];
            const toNode = nodeMap.get(conn.to);
            if (toNode) {
              const pos = getBezierPoint(0, node, toNode);
              newPackets.push({ id: genPacketId(), connId: conn.id, progress: 0, x: pos.x, y: pos.y });
              audioManager.playNodePulse('input', 0.5);
            }
          }
        }
      });

      // 2. Move packets
      const arrivals: { targetId: string }[] = [];
      const moving: GamePacket[] = [];
      const speed = 0.012 * prev.packetSpeed;

      [...packets, ...newPackets].forEach(p => {
        const conn = conns.find(c => c.id === p.connId);
        if (!conn) return;
        const fromNode = nodeMap.get(conn.from);
        const toNode = nodeMap.get(conn.to);
        if (!fromNode || !toNode) return;

        const newProgress = p.progress + speed;
        if (newProgress >= 1) {
          arrivals.push({ targetId: conn.to });
        } else {
          const pos = getBezierPoint(newProgress, fromNode, toNode);
          moving.push({ ...p, progress: newProgress, x: pos.x, y: pos.y });
        }
      });

      // 3. Handle arrivals
      arrivals.forEach(({ targetId }) => {
        const target = nodeMap.get(targetId);
        if (!target) return;
        if (target.type === 'output') {
          score += 10;
          upgradePoints += 5; // Earn points for successful delivery
          target.bloomLevel = 1.0;
          audioManager.playNodePulse('output', 1.0);
        } else if (target.type !== 'input') {
          target.queue = Math.min(target.queue + 1, target.capacity + 4);
        }
      });

      // Tutorial progression
      if (!prev.tutorialCompleted) {
        const hasConnections = prev.connections.length > 0;
        const hasInputToHidden = prev.connections.some(c => {
          const from = nodes.find(n => n.id === c.from);
          const to = nodes.find(n => n.id === c.to);
          return from?.type === 'input' && to?.type === 'hidden';
        });
        const hasHiddenToOutput = prev.connections.some(c => {
          const from = nodes.find(n => n.id === c.from);
          const to = nodes.find(n => n.id === c.to);
          return from?.type === 'hidden' && to?.type === 'output';
        });
        const packetsHaveMoved = packetsProcessed > prev.packetsProcessed;

        let nextStep = prev.tutorialStep;
        if (prev.tutorialStep === 0 && hasConnections) nextStep = 1;
        if (prev.tutorialStep === 1 && hasInputToHidden) nextStep = 3;
        if (prev.tutorialStep === 3 && hasHiddenToOutput) nextStep = 4;
        if (prev.tutorialStep === 4 && packetsHaveMoved) nextStep = 5;
        if (prev.tutorialStep === 7) nextStep = 8;

        const tutorialComplete = nextStep >= 8;

        if (nextStep !== prev.tutorialStep || tutorialComplete) {
          const tutorialMsg = TUTORIAL_STEPS[nextStep] || TUTORIAL_STEPS[TUTORIAL_STEPS.length - 1];
          return {
            ...prev,
            tutorialStep: nextStep,
            tutorialCompleted: tutorialComplete,
            tutorialMessage: tutorialMsg.message,
            nodes, connections: conns,
            packets: moving,
            score,
            packetsProcessed, epochProgress,
            phase: prev.phase,
            upgradeCount: prev.upgradeCount,
            frozenCount: prev.frozenCount,
            message: prev.message,
          };
        }
      }

      // 4. Process hidden/attention/generative nodes
      const processingPackets: GamePacket[] = [];

      nodes
        .filter(n => ['hidden', 'attention', 'generative'].includes(n.type) && !n.frozen && !n.broken)
        .forEach(node => {
          if (node.queue > 0) {
            node.queue--;
            packetsProcessed++;
            score += 1;
            upgradePoints += 1; // Earn points for processing
            audioManager.playNodePulse(node.type, Math.min(1.0, node.queue / node.capacity));

            const outConns = connsByFrom.get(node.id) || [];
            if (outConns.length > 0) {
              let conn: GameConnection;
              if (node.type === 'attention') {
                // Smart routing: pick least loaded conn
                conn = outConns.reduce((best, c) => c.load < best.load ? c : best);
              } else {
                conn = outConns[Math.floor(Math.random() * outConns.length)];
              }
              const toNode = nodeMap.get(conn.to);
              if (toNode) {
                const pos = getBezierPoint(0, node, toNode);
                processingPackets.push({
                  id: genPacketId(), connId: conn.id, progress: 0, x: pos.x, y: pos.y,
                });
              }
            }
          }

          // Update stress
          node.stress = Math.min(1.0, node.queue / node.capacity);

          if (node.stress >= 1.0) {
            // Overloaded: rapid freeze progress
            node.frozenProgress = Math.min(1.0, node.frozenProgress + 0.02);
          } else if (node.stress > 0.6) {
            // Warning: slow freeze progress
            node.frozenProgress = Math.min(1.0, node.frozenProgress + 0.006);
          } else {
            // Recovering
            node.frozenProgress = Math.max(0, node.frozenProgress - 0.015);
          }

          // JAM/BREAKDOWN MECHANIC
          if (node.frozenProgress >= 1.0 && !node.frozen) {
            node.frozen = true;
            node.queue = 0; // Clear queue on freeze
            // 35% chance to break permanently if fully overloaded
            if (node.stress >= 1.0 && Math.random() < 0.35) {
              node.broken = true;
            }
          }
        });

      // Bloom fade for output nodes
      nodes.filter(n => n.type === 'output').forEach(n => {
        if (n.bloomLevel > 0) n.bloomLevel = Math.max(0, n.bloomLevel - 0.07);
      });

      // Update connection loads
      const connLoadMap: Record<string, number> = {};
      moving.forEach(p => {
        connLoadMap[p.connId] = (connLoadMap[p.connId] || 0) + 1;
      });
      conns.forEach(c => {
        c.load = Math.min(1, (connLoadMap[c.id] || 0) / 4);
      });

      const finalPackets = [...moving, ...processingPackets].slice(0, 120);

      // Check upgrade trigger - POINT BASED SYSTEM
      const upgradeThreshold = 100 * Math.pow(1.3, prev.upgradeCount);
      let phase: GameState['phase'] = prev.phase;
      let upgradeCount = prev.upgradeCount;

      if (upgradePoints >= upgradeThreshold) {
        // phase = 'upgrading'; // DISABLE AUTO MODAL
        upgradeCount++;
      }

      // Check epoch end
      const processable = nodes.filter(n => ['hidden', 'attention', 'generative'].includes(n.type));
      const frozenNodes = processable.filter(n => n.frozen);
      const frozenCount = frozenNodes.length;
      const frozenRatio = processable.length > 0 ? frozenCount / processable.length : 0;

      if (frozenRatio >= 0.55 || epochProgress >= 100) {
        phase = 'epoch_end';
      }

      let message = prev.message;
      if (frozenRatio > 0.3 && frozenRatio < 0.55 && tick % 60 === 0) {
        message = 'Внимание: узлы перегружены! Разгрузите сеть.';
      } else if (tick % 120 === 0 && message) {
        message = null;
      }

      // Procedural Audio Updates
      audioManager.updateStress(frozenRatio);
      audioManager.updateTempo(prev.packetSpeed);

      return {
        ...prev,
        nodes, connections: conns,
        packets: finalPackets,
        score,
        packetsProcessed, epochProgress,
        phase, upgradeCount, frozenCount,
        upgradePoints,
        message,
      };
    });
  }, []);

  // ── Start/stop loop ──
  useEffect(() => {
    intervalRef.current = setInterval(gameTick, 50);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [gameTick]);

  // ── WASD Camera movement ────────────────────────────────────────────────────
  useEffect(() => {
    const keysPressed = new Set<string>();
    let animationFrameId: number;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
        keysPressed.add(e.key.toLowerCase());
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.key.toLowerCase());
      if (e.code === 'Space') {
        setState(prev => ({ ...prev, paused: !prev.paused }));
      }
    };

    const updateCamera = () => {
      const CAMERA_SPEED = 10;
      let dx = 0;
      let dy = 0;

      if (keysPressed.has('w')) dy += CAMERA_SPEED;
      if (keysPressed.has('s')) dy -= CAMERA_SPEED;
      if (keysPressed.has('a')) dx += CAMERA_SPEED;
      if (keysPressed.has('d')) dx -= CAMERA_SPEED;

      if (dx !== 0 || dy !== 0) {
        setState(prev => ({
          ...prev,
          viewOffsetX: prev.viewOffsetX + dx,
          viewOffsetY: prev.viewOffsetY + dy,
        }));
      }

      animationFrameId = requestAnimationFrame(updateCamera);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    animationFrameId = requestAnimationFrame(updateCamera);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // ── Actions ──
  const setTool = useCallback((tool: Tool) => {
    setState(prev => ({ ...prev, selectedTool: tool, connectFrom: null, selectedId: null }));
  }, []);

  const handleNodeClick = useCallback((nodeId: string) => {
    setState(prev => {
      if (prev.selectedTool === 'connect') {
        if (!prev.connectFrom) {
          return { ...prev, connectFrom: nodeId };
        }
        // Create connection
        if (prev.connectFrom !== nodeId) {
          const exists = prev.connections.some(
            c => c.from === prev.connectFrom && c.to === nodeId
          );
          if (!exists) {
            const newConn: GameConnection = {
              id: genConnId(),
              from: prev.connectFrom,
              to: nodeId,
              load: 0,
            };
            return {
              ...prev,
              connections: [...prev.connections, newConn],
              connectFrom: null,
              message: 'Синапс создан',
            };
          }
        }
        audioManager.playConnection();
        return { ...prev, connectFrom: null };
      }

      if (prev.selectedTool === 'dropout') {
        const newNodes = prev.nodes.filter(n => n.id !== nodeId);
        const newConns = prev.connections.filter(c => c.from !== nodeId && c.to !== nodeId);
        const newPackets = prev.packets.filter(p => {
          const conn = prev.connections.find(c => c.id === p.connId);
          return conn && conn.from !== nodeId && conn.to !== nodeId;
        });
        return { ...prev, nodes: newNodes, connections: newConns, packets: newPackets, message: 'Узел удалён' };
      }

      return { ...prev, selectedId: prev.selectedId === nodeId ? null : nodeId };
    });
  }, []);

  const handleConnectionClick = useCallback((connId: string) => {
    setState(prev => {
      if (prev.selectedTool === 'dropout') {
        return {
          ...prev,
          connections: prev.connections.filter(c => c.id !== connId),
          packets: prev.packets.filter(p => p.connId !== connId),
          message: 'Синапс удалён',
        };
      }
      return prev;
    });
  }, []);

  const handleCanvasClick = useCallback((worldX: number, worldY: number) => {
    setState(prev => {
      if (prev.pendingNodeType) {
        const type = prev.pendingNodeType;

        // Check node limits
        const limits = getNodeLimits(prev.epoch);
        const nodeCounts = new Map(prev.nodes.map(n => [n.type, 0]));
        prev.nodes.forEach(n => nodeCounts.set(n.type, (nodeCounts.get(n.type) || 0) + 1));

        const currentCount = nodeCounts.get(type) || 0;
        const limit = limits[type as keyof typeof limits];

        if (limit !== undefined && currentCount >= limit) {
          return { ...prev, message: `Лимит: ${limit} ${type} узлов`, pendingNodeType: null };
        }

        if (prev.inventory[type] <= 0) {
          return { ...prev, message: 'Узлов нет в запасе', pendingNodeType: null };
        }

        const labelMap: Record<string, string> = {
          input: 'ВХ', hidden: 'СЛ', output: 'ВЫХ',
          attention: 'ВНМ', generative: 'ГЕН',
        };
        const capMap: Record<string, number> = {
          input: 5, hidden: 5, output: 999,
          attention: 8, generative: 6,
        };
        const newNode: GameNode = makeNode(
          genNodeId(), type, worldX, worldY,
          labelMap[type] || 'НОВ', capMap[type] || 5
        );
        const newInventory = { ...prev.inventory, [type]: prev.inventory[type] - 1 };
        return {
          ...prev,
          nodes: [...prev.nodes, newNode],
          inventory: newInventory,
          pendingNodeType: null,
          message: 'Узел размещён'
        };
      }
      return { ...prev, connectFrom: null, selectedId: null };
    });
  }, []);

  const moveNode = useCallback((nodeId: string, x: number, y: number) => {
    setState(prev => ({
      ...prev,
      nodes: prev.nodes.map(n => n.id === nodeId ? { ...n, x, y } : n),
    }));
  }, []);

  const applyUpgrade = useCallback((upgrade: UpgradeOption) => {
    setState(prev => {
      // Calculate cost based on geometric progression
      const baseCosts: Record<string, number> = {
        speed: 150,
        capacity: 120,
        dropout_clear: 80,
        add_attention: 200,
        add_generative: 250,
        add_input: 100,
        add_output: 100,
        add_hidden: 130,
        bandwidth: 180,
        repair_nodes: 150,
      };
      const baseCost = baseCosts[upgrade.id] || 100;
      const purchaseCount = prev.upgradePurchases[upgrade.id] || 0;
      const cost = Math.floor(baseCost * Math.pow(1.5, purchaseCount));

      if (prev.upgradePoints < cost) {
        return { ...prev, message: 'Недостаточно очков!' };
      }

      let nodes = prev.nodes.map(n => ({ ...n }));
      let packetSpeed = prev.packetSpeed;
      let pendingNodeType: GameState['pendingNodeType'] = null;
      let inventory = { ...prev.inventory };
      const newPurchases = { ...prev.upgradePurchases };
      newPurchases[upgrade.id] = (newPurchases[upgrade.id] || 0) + 1;

      switch (upgrade.type) {
        case 'speed':
          packetSpeed = Math.min(prev.packetSpeed * 1.4, 3);
          break;
        case 'capacity':
          nodes = nodes.map(n => ['hidden', 'attention', 'generative'].includes(n.type)
            ? { ...n, capacity: n.capacity + 3 }
            : n);
          break;
        case 'dropout_clear': {
          const stressed = nodes
            .filter(n => ['hidden', 'attention', 'generative'].includes(n.type))
            .sort((a, b) => b.stress - a.stress)
            .slice(0, 3);
          const clearedIds = new Set(stressed.map(n => n.id));
          nodes = nodes.map(n => clearedIds.has(n.id)
            ? { ...n, queue: 0, stress: 0, frozenProgress: Math.max(0, n.frozenProgress - 0.5), frozen: false }
            : n);
          break;
        }
        case 'add_attention':
          inventory.attention++;
          pendingNodeType = 'attention';
          break;
        case 'add_generative':
          inventory.generative++;
          pendingNodeType = 'generative';
          break;
        case 'add_input':
          inventory.input++;
          pendingNodeType = 'input';
          break;
        case 'add_output':
          inventory.output++;
          pendingNodeType = 'output';
          break;
        case 'add_hidden':
          inventory.hidden++;
          pendingNodeType = 'hidden';
          break;
        case 'bandwidth':
          nodes = nodes.map(n => ['hidden', 'attention'].includes(n.type)
            ? { ...n, capacity: n.capacity + 1, frozenProgress: Math.max(0, n.frozenProgress - 0.2) }
            : n);
          break;
        case 'repair_nodes':
          nodes = nodes.map(n => ({ ...n, broken: false, frozen: false, frozenProgress: 0, stress: 0 }));
          break;
      }

      // Replace the upgrade in the choices
      let upgradeChoices = [...prev.upgradeChoices];
      const slotIndex = upgradeChoices.findIndex(u => u.id === upgrade.id);
      if (slotIndex !== -1) {
        const currentIds = new Set(upgradeChoices.map(u => u.id));
        const pool = ALL_UPGRADES.filter(u => !currentIds.has(u.id));
        if (pool.length > 0) {
          upgradeChoices[slotIndex] = pool[Math.floor(Math.random() * pool.length)];
        }
      }

      return {
        ...prev,
        nodes, packetSpeed, pendingNodeType, inventory,
        upgradePoints: prev.upgradePoints - cost,
        upgradePurchases: newPurchases,
        upgradeChoices,
        phase: 'playing',
        message: pendingNodeType ? `Куплено: ${upgrade.nameRu}. Разместите узел или сохраните в запасе.` : `Апгрейд применён: ${upgrade.nameRu}`,
      };
    });
  }, []);

  const startNewEpoch = useCallback((continueNet: boolean = false) => {
    tickRef.current = 0;
    setState(prev => {
      if (continueNet) {
        // Keep nodes and connections, reset frozen state
        const resetNodes = prev.nodes.map(n => ({
          ...n,
          frozen: false,
          frozenProgress: 0,
          queue: 0,
          stress: 0,
          bloomLevel: 0,
          broken: false,
        }));
        return {
          ...prev,
          nodes: resetNodes,
          packets: [],
          score: prev.score, // Keep score
          epoch: prev.epoch + 1,
          epochProgress: 0,
          phase: 'playing',
          frozenCount: 0,
          packetsProcessed: prev.packetsProcessed,
          upgradeCount: prev.upgradeCount,
          upgradePoints: prev.upgradePoints,
          upgradePurchases: prev.upgradePurchases,
          message: `Эпоха ${prev.epoch + 1}: Сеть сохранена`,
          continueNetwork: false,
        };
      } else {
        // Full reset
        return {
          ...INITIAL_STATE,
          epoch: prev.epoch + 1,
          message: `Эпоха ${prev.epoch + 1} началась`,
        };
      }
    });
  }, []);

  const getUpgradeChoices = useCallback((): UpgradeOption[] => {
    const shuffled = [...ALL_UPGRADES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, []);

  const advanceTutorial = useCallback(() => {
    setState(prev => {
      const nextStep = Math.min(prev.tutorialStep + 1, TUTORIAL_STEPS.length - 1);
      const tutorialComplete = nextStep >= TUTORIAL_STEPS.length - 1;
      const tutorialMsg = TUTORIAL_STEPS[nextStep];
      return {
        ...prev,
        tutorialStep: nextStep,
        tutorialCompleted: tutorialComplete,
        tutorialMessage: tutorialMsg.message,
      };
    });
  }, []);

  const completeTutorial = useCallback(() => {
    setState(prev => ({
      ...prev,
      tutorialStep: TUTORIAL_STEPS.length - 1,
      tutorialCompleted: true,
      tutorialMessage: null,
      message: 'Обучение завершено',
    }));
  }, []);

  const handleZoom = useCallback((delta: number) => {
    setState(prev => {
      const zoomSpeed = 0.001;
      const newScale = Math.min(2.0, Math.max(0.5, prev.viewScale - delta * zoomSpeed));
      return { ...prev, viewScale: newScale };
    });
  }, []);

  const handleWheelZoom = useCallback((deltaY: number, mouseX: number, mouseY: number) => {
    setState(prev => {
      const zoomSpeed = 0.0015;
      const oldScale = prev.viewScale;
      const newScale = Math.min(2.0, Math.max(0.5, oldScale - deltaY * zoomSpeed));

      // Calculate offset adjustment to zoom towards cursor
      const scaleChange = newScale / oldScale;
      const newOffsetX = mouseX - (mouseX - prev.viewOffsetX) * scaleChange;
      const newOffsetY = mouseY - (mouseY - prev.viewOffsetY) * scaleChange;

      return {
        ...prev,
        viewScale: newScale,
        viewOffsetX: newOffsetX,
        viewOffsetY: newOffsetY,
      };
    });
  }, []);

  return {
    state,
    setTool,
    handleNodeClick,
    handleConnectionClick,
    handleCanvasClick,
    moveNode,
    applyUpgrade,
    startNewEpoch,
    getUpgradeChoices,
    advanceTutorial,
    completeTutorial,
    handleZoom,
    handleWheelZoom,
  };
}
