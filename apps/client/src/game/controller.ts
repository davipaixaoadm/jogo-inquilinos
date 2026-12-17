import {
  blockedTiles,
  buyFurniture,
  canPlace,
  canStep,
  edgeKey,
  edgeKind,
  findFreeSpot,
  findPath,
  floorAt,
  formatMoney,
  FURNITURE_TYPES,
  furnitureType,
  entrances,
  isDoor,
  isFloorItem,
  isInsideRoom,
  isOuterEdge,
  isWallItem,
  itemsOn,
  KITNET,
  nextDirections,
  occupiedTiles,
  putFurniture,
  sameEdge,
  sameTile,
  sellFurniture,
  setFloor,
  setWall,
  wallAt,
  storeFurniture,
  wallEdges,
  wallTurns,
  withMoved,
  zoneAt as zoneOf,
  closedTiles,
  homeEstimate,
  renovateHome,
  sanitizeLayout,
  setInnerWall,
  setOpening,
  moveEntrance,
  type Edge,
  type Home,
  type HomeEstimate,
  type PlacedFurniture,
  type FinishKind,
  type Room,
  type RoomLayout,
  type FurnitureType,
  type Tile,
  type Wallet,
} from '@inquilinos/shared';
import {
  furnitureArt,
  furnitureFrame,
  furnitureFrameCount,
  furnitureLying,
  furnitureSeat,
  furnitureSeatCover,
  furnitureSurface,
} from '../furniture/art';
import {
  AVATAR_ART,
  composeAvatar,
  composeLyingHead,
  type AvatarImage,
  type AvatarPoint,
  type AvatarPart,
  type Look,
} from '../avatar/compose';
import { sanitizeLook } from '../avatar/look';
import { loadLook, saveLook } from '../avatar/lookStorage';
import { facingFor, walkPose, type Facing } from '../avatar/motion';
import { CLOSED_DOOR, doorFrame, throughDoor, updateDoor, type DoorState } from './doors';
import {
  clampCamera,
  fitCamera,
  panCamera,
  screenToWorld,
  zoomCameraAt,
  zoomLimits,
  type Camera,
} from './camera';
import { depthOrder, type DepthBox } from './depth';
import {
  coversTiles,
  inZone,
  paintedPolygon,
  shadePolygons,
  wallsCovering,
  zoneTiles,
  type Zone,
} from './focus';
import {
  ART_SCALE,
  avatarBox,
  dropTarget,
  furnitureBox,
  wallBox,
  furnitureLift,
  furnitureRect,
  hitFurniture,
  wallSpot,
  wallTarget,
  type TopSurface,
} from './furniture';
import { distance, listenGestures } from './gestures';
import {
  hitsWall,
  LOW_WALL,
  roomSurfaces,
  wallEndFrom,
  wallPiece,
  type SurfaceChoice,
  type WallPiece,
} from './surfaces';
import { DEFAULT_FLOOR, DEFAULT_WALL, surfaceArt, WALL_ART_HEIGHT } from '../surfaces/art';
import { tileToWorld, worldToTile, type Point } from './iso';
import { loadFinishes, saveFinishes } from './finishStorage';
import { loadLayout, saveLayout } from './layoutStorage';
import { loadPlan, savePlan } from './planStorage';
import { edgeGuides, edgeNear } from './works';
import { loadTestMoney, loadWallet, saveWallet, withTestMoney } from './walletStorage';
import { Walker } from './walker';
import { bedExit, bedTiles, isBed, pathFromBed, pathToBed } from './beds';
import {
  facesAway,
  isSeat,
  pathToSeat,
  SEAT_COVER_ID,
  seatedBox,
  seatExit,
  seatFacing,
  seatTileNear,
  type SeatSpot,
} from './seats';
import {
  AVATAR_ID,
  AVATAR_LEGS_ID,
  type CreateView,
  type FurnitureSprite,
  type SceneView,
  type WallSprite,
} from './engines/types';

export interface GameStats {
  fps: number;
}

/** Móvel como a interface mostra: o id dele na sala e o item do catálogo. */
export interface FurnitureLabel {
  id: string;
  type: FurnitureType;
}

/** Móvel do inventário: na sala ou guardado, e quanto o jogador pagou. */
export interface InventoryItem extends FurnitureLabel {
  placed: boolean;
  paid: number;
}

/** A aba da reforma: piso e parede (acabamentos), ou obra (levantar e derrubar paredes de dentro). */
export type RenovationKind = FinishKind | 'obra';
/** Ferramenta da obra: levantar e derrubar parede, abrir ou fechar vão, mudar a entrada. */
export type WorkTool = 'levantar' | 'derrubar' | 'vao' | 'entrada';

/**
 * O que a reforma faz: pôr o piso ou a parede `id`, ou, com `id` null, tirar
 * (volta ao cimento ou ao reboco); na obra, levantar ou derrubar parede.
 */
export type RenovationTool =
  { kind: FinishKind; id: string | null } | { kind: 'obra'; id: WorkTool };

/** Reforma aberta, como a interface mostra: a ferramenta e o orçamento até agora. */
export interface RenovationUi extends HomeEstimate {
  /** A aba: piso e obra (as paredes de dentro ficam baixas) ou parede. */
  kind: RenovationKind;
  /** Null: nada escolhido (um dedo move a câmera). */
  tool: RenovationTool | null;
  /** Móveis que voltam para o inventário ao concluir: a obra passou por eles. */
  displaced: number;
  /** A planta do rascunho deixa cômodo sem caminho até a entrada (não conclui). */
  closed: boolean;
}

/** O que a interface (React) mostra. */
export interface GameUiState {
  money: number;
  /** Móveis do jogador (na sala e guardados), na ordem do catálogo. */
  inventory: InventoryItem[];
  /** Móvel selecionado para mexer. */
  selected: FurnitureLabel | null;
  /** Aviso curto; some sozinho. */
  message: string | null;
  /** Reforma aberta (a casa sem móveis), ou null. */
  renovation: RenovationUi | null;
  /** O visual do avatar. */
  look: Look;
}

/** Jogo rodando: estado para a interface e ações dos botões. */
export interface Game {
  getState(): GameUiState;
  subscribe(listener: () => void): () => void;
  /** Põe na sala um móvel guardado, no lugar livre mais perto do meio, já selecionado. */
  placeStored(id: string): void;
  /** Compra um item do catálogo; ele fica guardado. */
  buy(typeId: string): void;
  /** Vende um móvel do jogador (na sala ou guardado) pela metade do que pagou. */
  sell(id: string): void;
  rotateSelected(): void;
  storeSelected(): void;
  deselect(): void;
  /** Abre a reforma: a casa sem móveis, para pôr e tirar pisos e paredes. */
  startRenovation(): void;
  /** Troca a aba da reforma (piso, parede ou obra); solta a ferramenta da outra aba. */
  setRenovationKind(kind: RenovationKind): void;
  /** Escolhe o que pintar (null: nada). */
  chooseFinish(tool: RenovationTool | null): void;
  /** Desfaz o rascunho e fecha a reforma, sem custo. */
  cancelRenovation(): void;
  /** Paga o orçamento de uma vez, grava os pisos e as paredes e fecha a reforma. */
  finishRenovation(): void;
  /** Troca o visual do avatar (grátis) e salva. */
  setLook(look: Look): void;
  destroy(): void;
}

/** Sem entrada na planta, o avatar começa aqui (com entrada, chega por ela). */
const AVATAR_START: Tile = { x: 3, y: 5 };
const MESSAGE_MS = 2500;
/** Opacidade do móvel enquanto é arrastado, para ver o piso embaixo. */
const DRAG_ALPHA = 0.6;
/** Avermelha o móvel arrastado quando o lugar não serve. */
const INVALID_TINT = 0xff8080;
/** Escurece o que é de um cômodo fora de foco (o mesmo tom da sombra do piso). */
const DIM_TINT = 0x8c8f9a;
/** Móvel de outro cômodo que cobre o cômodo em foco: quase some. */
const COVER_ALPHA = 0.15;
/** Passo da pincelada (px de mundo, menos que meio tile): o arrastar rápido não pula tiles. */
const PAINT_STEP = 8;

const tileKey = (tile: Tile) => `${tile.x},${tile.y}`;

/** Tile livre mais perto de `wanted` (o layout salvo pode ter um móvel onde o avatar começa). */
function nearestWalkable(room: Room, wanted: Tile, isWalkable: (tile: Tile) => boolean): Tile {
  let best = wanted;
  let bestDistance = Infinity;
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      const distance = (x - wanted.x) ** 2 + (y - wanted.y) ** 2;
      if (distance < bestDistance && isWalkable({ x, y })) {
        best = { x, y };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/**
 * O assento do avatar (sentado ou indo sentar), com a altura dele em px da
 * arte; ou a cama (deitado ou indo deitar), com o tile da cabeceira.
 */
interface Seat extends SeatSpot {
  height: number;
  bed: boolean;
}

/** Móvel selecionado. `preview` é onde ele aparece agora (muda enquanto arrasta). */
interface Selection {
  id: string;
  preview: PlacedFurniture;
  /**
   * Arrastando: distância do dedo até o centro do tile de trás (subido, se
   * o item está em cima de um tampo), em px de mundo.
   */
  grab: Point | null;
  /** O lugar do `preview` é válido. */
  valid: boolean;
}

/** Reforma aberta: o rascunho da planta e dos acabamentos, que só vale ao concluir. */
interface RenovationDraft {
  draft: Home;
  kind: RenovationKind;
  tool: RenovationTool | null;
  /** Na aba da parede: o cômodo que aparece inteiro (as paredes de dentro na frente dele abaixam). */
  focus: Zone | null;
  /** O rascunho antes da pincelada: se encostar um segundo dedo, volta para ele. */
  strokeStart: Home | null;
  /** Último ponto da pincelada, em px de mundo. */
  last: Point | null;
}

/** As bordas onde o item de parede fica (a porta, só uma: a do vão). */
function itemEdges(item: PlacedFurniture): Edge[] {
  return occupiedTiles(item).map((t) => ({ ...t, direction: item.direction === 0 ? 0 : 1 }));
}

/** Trecho de parede de dentro como está desenhado agora. */
interface ShownWall {
  id: string;
  edge: Edge;
  height: number;
  opening: boolean;
  box: DepthBox;
  /** De um cômodo fora de foco: escurece. */
  dim: boolean;
}

/**
 * Kitnet: tocar no piso para andar (desviando dos móveis e das paredes), ou
 * numa porta de dentro para ir ao outro cômodo; arrastar para mover a câmera,
 * pinça para zoom. Toque longo num móvel
 * seleciona e arrasta; com ele selecionado, dá para girar e guardar pelos
 * botões. As paredes de dentro que tampam o cômodo do avatar (ou do móvel
 * selecionado) abaixam.
 */
export async function startGame(
  host: HTMLElement,
  createView: CreateView,
  onStats?: (stats: GameStats) => void,
): Promise<Game> {
  /** A planta: a do começo, ou a salva depois de uma obra. */
  let room = loadPlan(KITNET);
  let layout = loadLayout(room);
  const saved = loadWallet(layout);
  saveWallet(saved);
  /** Dinheiro infinito para testar: o salvo fica com o dinheiro de verdade. */
  const testMoney = loadTestMoney();
  let wallet: Wallet = withTestMoney(saved, testMoney);
  let blocked = new Set<string>();
  const updateBlocked = () => {
    blocked = new Set(blockedTiles(layout.placed).map(tileKey));
  };
  updateBlocked();
  const isWalkable = (tile: Tile) => isInsideRoom(room, tile) && !blocked.has(tileKey(tile));
  /** O avatar só passa de um cômodo para o outro pelos vãos. */
  const step = (from: Tile, to: Tile) => canStep(room, from, to);
  const entrance = entrances(room)[0] ?? null;
  const walker = new Walker(nearestWalkable(room, entrance ?? AVATAR_START, isWalkable));
  /** Portas abrindo e fechando (só no desenho, nada é gravado). */
  const doorStates = new Map<string, DoorState>();
  // O avatar chega em casa: começa na entrada, com a porta aberta, e dá um passo para dentro.
  if (entrance && sameTile(walker.position, entrance)) {
    const inside =
      entrance.direction === 0
        ? { x: entrance.x, y: entrance.y + 1 }
        : { x: entrance.x + 1, y: entrance.y };
    if (isWalkable(inside)) walker.follow([inside]);
    const door = layout.placed.find((p) => isDoor(p) && sameEdge(itemEdges(p)[0]!, entrance));
    if (door) doorStates.set(door.id, { open: 1, held: true });
  }
  let marker: Tile | null = null;
  /** Onde o avatar está sentado ou vai sentar (tocou numa cadeira ou num sofá), ou deitar. */
  let seat: Seat | null = null;
  /** Sentado (ou deitado) agora: chegou no tile do assento (ou da cabeceira) e parou. */
  const seated = (): Seat | null =>
    seat && !walker.isWalking && sameTile(walker.position, seat.tile) ? seat : null;
  /** Deitado agora na cama. */
  const lying = (): Seat | null => {
    const sitting = seated();
    return sitting?.bed ? sitting : null;
  };
  /** Caminho até o tile; deitado, sai da cama antes (pelo lado mais curto). */
  const pathFromHere = (to: Tile) => {
    const bed = lying();
    return bed
      ? pathFromBed(bed.tile, bed.direction, to, isWalkable, step)
      : findPath(walker.pathStart, to, isWalkable, step);
  };
  /** Caixa do avatar sentado na ordem de desenho (null de pé). */
  const sittingBox = () => {
    const sitting = seated();
    return sitting && seatedBox(sitting.tile, sitting.direction);
  };
  /** O assento em que está sentado agora, para saber quando desenhar a sala de novo. */
  const seatedKey = () => {
    const sitting = seated();
    return sitting && `${sitting.id}|${sitting.direction}`;
  };
  let view: SceneView | null = null;
  let selection: Selection | null = null;
  let finishes = loadFinishes(room);
  let renovation: RenovationDraft | null = null;
  /** O visual do avatar (grátis, salvo no navegador). */
  let look = loadLook();

  // Estado da interface.
  let message: string | null = null;
  let messageTimer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();
  const catalogOrder = Object.keys(FURNITURE_TYPES);
  const label = (id: string, typeId: string): FurnitureLabel => ({
    id,
    type: furnitureType(typeId),
  });
  const placedIds = () => new Set(layout.placed.map((p) => p.id));
  const buildUiState = (): GameUiState => {
    const inRoom = placedIds();
    return {
      money: wallet.money,
      inventory: [...layout.placed, ...layout.stored]
        .sort((a, b) => catalogOrder.indexOf(a.type) - catalogOrder.indexOf(b.type))
        .map((item) => ({
          ...label(item.id, item.type),
          placed: inRoom.has(item.id),
          paid: wallet.paid[item.id] ?? 0,
        })),
      selected: selection ? label(selection.id, selection.preview.type) : null,
      message,
      renovation: renovation && renovationUi(renovation),
      look,
    };
  };
  /** A casa como está gravada. */
  const home = (): Home => ({ room, finishes });
  /** A planta desenhada: a do rascunho, na reforma. */
  const shownRoom = () => renovation?.draft.room ?? room;
  const renovationUi = ({ draft, kind, tool }: RenovationDraft): RenovationUi => {
    const kept = draft.room === room ? layout : sanitizeLayout(draft.room, layout);
    return {
      kind,
      tool,
      ...homeEstimate(home(), draft),
      displaced: kept.stored.length - layout.stored.length,
      closed: closedTiles(draft.room).length > 0,
    };
  };
  let uiState = buildUiState();
  const emit = () => {
    uiState = buildUiState();
    for (const listener of listeners) listener();
  };
  const showMessage = (text: string) => {
    message = text;
    emit();
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = null;
      messageTimer = null;
      emit();
    }, MESSAGE_MS);
  };

  // Piso e paredes: os da reforma (o rascunho, enquanto ela está aberta), ou o cimento e o reboco.
  const surfaceChoice: SurfaceChoice = {
    floor: (tile) =>
      surfaceArt(floorAt(renovation?.draft.finishes ?? finishes, tile) ?? DEFAULT_FLOOR),
    wall: (edge) =>
      surfaceArt(wallAt(renovation?.draft.finishes ?? finishes, edge) ?? DEFAULT_WALL),
  };

  // Paredes de dentro: altas, ou baixas quando tampam o cômodo que importa agora.
  const outerEdges = wallEdges(room).filter(isOuterEdge);
  const innerCache = new WeakMap<Room, Edge[]>();
  /** As paredes de dentro da planta desenhada (a do rascunho, na obra). */
  const innerEdges = () => {
    const plan = shownRoom();
    let edges = innerCache.get(plan);
    if (!edges) {
      edges = wallEdges(plan).filter((edge) => !isOuterEdge(edge));
      innerCache.set(plan, edges);
    }
    return edges;
  };
  const wallId = (edge: Edge) => `parede:${edgeKey(edge)}`;
  /** O cômodo do tile: o que fica entre paredes (a sala e a cozinha americana são um só). */
  const zoneAt = (tile: Tile): Zone | null => zoneOf(room, tile);
  /**
   * O cômodo que tem que aparecer inteiro: as paredes de dentro na frente dele
   * abaixam ('all': todas). Na reforma do piso e da obra e mexendo num móvel,
   * todas; com um quadro selecionado, o cômodo dele; senão, o do avatar.
   */
  const focusArea = (): Zone | 'all' | null => {
    if (renovation) return renovation.kind === 'parede' ? renovation.focus : 'all';
    if (selection) return isWallItem(selection.preview) ? zoneAt(selection.preview) : 'all';
    const { x, y } = walker.position;
    return zoneAt({ x: Math.round(x), y: Math.round(y) });
  };
  let shownFocus: Zone | 'all' | null = null;
  /** O cômodo que fica destacado (os outros escurecem): o do foco, menos na reforma. */
  const highlightedArea = (): Zone | null =>
    renovation || shownFocus === 'all' ? null : shownFocus;
  let shownWalls: ShownWall[] = [];
  let wallsKey = '';
  /** Cômodo destacado da sombra desenhada. */
  let shadedArea: Zone | null = null;
  const pieces = new Map<string, WallPiece>();
  /** Monta os trechos de parede de dentro (só manda para o motor se mudar). */
  const drawWalls = () => {
    const plan = shownRoom();
    const focus = focusArea();
    shownFocus = focus;
    // Baixam as que encostam no cômodo em foco e as que cobrem ele na tela.
    const covering = new Set(
      focus === null || focus === 'all'
        ? []
        : wallsCovering(plan, focus, innerEdges()).map(edgeKey),
    );
    const bright = highlightedArea();
    shownWalls = innerEdges().map((edge) => {
      const low = focus === 'all' || covering.has(edgeKey(edge));
      return {
        id: wallId(edge),
        edge,
        height: low ? LOW_WALL : WALL_ART_HEIGHT,
        opening: edgeKind(plan, edge) === 'opening',
        box: wallBox(edge),
        dim: bright !== null && !inZone(plan, bright, edge),
      };
    });
    // A ponta de cada trecho aparece acima da parede que encosta nela.
    const heights = new Map(shownWalls.map(({ edge, height }) => [edgeKey(edge), height]));
    const heightOf = (edge: Edge) => {
      const kind = edgeKind(plan, edge);
      if (kind !== 'wall' && kind !== 'opening') return 0;
      return heights.get(edgeKey(edge)) ?? WALL_ART_HEIGHT;
    };
    const ends = shownWalls.map(({ edge }) => wallEndFrom(edge, heightOf));
    const keys = shownWalls.map(
      ({ edge, height }, i) =>
        `${edgeKey(edge)}|${surfaceChoice.wall(edge).name}|${height}|${ends[i]}`,
    );
    // Sombra dos outros cômodos no piso e nas paredes de fora.
    if (view && bright !== shadedArea) {
      shadedArea = bright;
      view.setShade(
        bright === null ? [] : shadePolygons(plan, (tile) => !inZone(plan, bright, tile)),
      );
    }
    const key = [...keys, ...shownWalls.map((w) => (w.dim ? 'd' : ''))].join(',');
    if (key === wallsKey || !view) return false;
    wallsKey = key;
    view?.setWalls(
      shownWalls.map(({ id, edge, height, opening, dim }, i): WallSprite => {
        let piece = pieces.get(keys[i]!);
        if (!piece) {
          piece = wallPiece(edge, surfaceChoice.wall(edge), height, opening, ends[i]!);
          pieces.set(keys[i]!, piece);
        }
        return { id, ...piece, ...(dim ? { tint: DIM_TINT } : {}) };
      }),
    );
    return true;
  };

  // Desenho dos móveis e ordem com o avatar e as paredes de dentro.
  let sprites: FurnitureSprite[] = [];
  /** Móveis de outros cômodos que cobrem o destacado: quase somem e não pegam o toque. */
  let coveringIds = new Set<string>();
  let objectIds: string[] = [];
  let furnitureBoxes: DepthBox[] = [];
  let lastOrder: string[] = [];
  /** Quadros das paredes de fora e tapetes: cada um na camada dele (não entram na ordem com os objetos). */
  let wallIds: string[] = [];
  let floorIds: string[] = [];
  /** Itens em cima de cada tampo, de trás para frente: desenhados logo depois do móvel. */
  let topIds = new Map<string, string[]>();
  /** Quadros das paredes de dentro: desenhados logo depois do último trecho de parede deles. */
  let hungIds = new Map<string, string[]>();
  /** Portas: na ordem com os objetos, como o trecho de parede delas (depois dele). */
  let doorIds: string[] = [];
  let doorBoxes: DepthBox[] = [];
  /** Assento de quem estava sentado quando a sala foi desenhada (null: ninguém). */
  let shownSeat: string | null = null;
  /** O que tampa o avatar sentado está desenhado: vai logo depois dele na ordem. */
  let coverDrawn = false;
  /** Sentado de costas: as canelas vão logo antes deste assento na ordem. */
  let legsBefore: string | null = null;
  /** Deitado: a cabeça (e a coberta por cima dela) vão logo depois desta cama na ordem. */
  let lyingIn: string | null = null;
  /** Reordena móveis, paredes de dentro, portas e avatar (só manda para o motor se mudar). */
  const updateDepth = (force = false) => {
    // Deitado, o avatar não entra na ordem: vai junto com a cama, logo depois dela.
    const inBed = lyingIn !== null && objectIds.includes(lyingIn) ? lyingIn : null;
    const boxes = [
      ...furnitureBoxes,
      ...shownWalls.map((w) => w.box),
      ...doorBoxes,
      ...(inBed ? [] : [sittingBox() ?? avatarBox(walker.position)]),
    ];
    const ids = [
      ...objectIds,
      ...shownWalls.map((w) => w.id),
      ...doorIds,
      ...(inBed ? [] : [AVATAR_ID]),
    ];
    const base = depthOrder(boxes).map((i) => ids[i]!);
    const rank = new Map(base.map((id, i) => [id, i]));
    const after = new Map<string, string[]>();
    for (const [id, walls] of hungIds) {
      const last = walls.reduce((a, b) => ((rank.get(b) ?? 0) > (rank.get(a) ?? 0) ? b : a));
      after.set(last, [...(after.get(last) ?? []), id]);
    }
    const order = [
      ...wallIds,
      ...floorIds,
      ...base.flatMap((id) => [
        ...(id === legsBefore ? [AVATAR_LEGS_ID] : []),
        id,
        ...(id === inBed ? [AVATAR_ID] : []),
        ...(topIds.get(id) ?? []),
        ...(after.get(id) ?? []),
        ...((id === AVATAR_ID || id === inBed) && coverDrawn ? [SEAT_COVER_ID] : []),
      ]),
    ];
    if (!force && order.join(',') === lastOrder.join(',')) return;
    lastOrder = order;
    view?.setDepthOrder(order);
  };
  /** Os móveis como aparecem agora: o selecionado no `preview`, com o que está em cima dele. */
  const shownFurniture = () =>
    selection ? withMoved(layout.placed, selection.preview) : layout.placed;
  const render = () => {
    drawWalls();
    // Na reforma, a casa aparece vazia.
    const shown = renovation ? [] : shownFurniture();
    // O que está em cima do móvel arrastado vai junto, do mesmo jeito.
    const dragged = new Set(
      selection?.grab ? [selection.id, ...itemsOn(shown, selection.id).map((p) => p.id)] : [],
    );
    // Quadro em parede baixa some (menos o selecionado).
    const low = new Set(
      shownWalls.filter((w) => w.height < WALL_ART_HEIGHT).map((w) => edgeKey(w.edge)),
    );
    const visible = shown.filter(
      (p) =>
        !isWallItem(p) ||
        p.id === selection?.id ||
        !itemEdges(p).some((edge) => low.has(edgeKey(edge))),
    );
    const outside = (p: PlacedFurniture) =>
      isWallItem(p) && !isDoor(p) && itemEdges(p).every(isOuterEdge);
    // A porta mostra o desenho de quanto ela está aberta (arrastada, fechada).
    const placedDoors = new Set(layout.placed.filter(isDoor).map((p) => p.id));
    for (const id of doorStates.keys()) if (!placedDoors.has(id)) doorStates.delete(id);
    // Sentado ou deitado agora; deitado, a cama mostra o corpo marcado na coberta.
    const sitting = seated();
    const artOf = (placed: PlacedFurniture) =>
      sitting?.bed && placed.id === sitting.id
        ? furnitureLying(placed.type, placed.direction).art
        : isDoor(placed)
          ? furnitureFrame(
              placed.type,
              dragged.has(placed.id)
                ? 0
                : doorFrame(
                    doorStates.get(placed.id) ?? CLOSED_DOOR,
                    furnitureFrameCount(placed.type),
                  ),
            )
          : furnitureArt(placed.type, placed.direction);
    const drawn = new Map(
      visible.map((placed) => {
        const art = artOf(placed);
        return [placed.id, { art, rect: furnitureRect(placed, art, furnitureLift(placed, shown)) }];
      }),
    );
    // Cômodo destacado: o que é dos outros escurece, e o móvel deles que cobre o
    // destacado na tela quase some (com o que está em cima dele).
    const bright = highlightedArea();
    const brightTiles = bright === null ? [] : zoneTiles(room, bright);
    const dimmed = (p: PlacedFurniture) =>
      bright !== null &&
      !(isWallItem(p) ? itemEdges(p) : occupiedTiles(p)).some((t) => inZone(room, bright, t));
    coveringIds = new Set();
    for (const base of shown) {
      if (base.on !== undefined || furnitureType(base.type).layer !== 'object' || !dimmed(base)) {
        continue;
      }
      const group = [base, ...itemsOn(shown, base.id)];
      const box = furnitureBox(base);
      const covers = group.some((p) => {
        const art = drawn.get(p.id);
        return (
          art !== undefined && coversTiles(box, paintedPolygon(art.art, art.rect), brightTiles)
        );
      });
      if (covers) for (const p of group) coveringIds.add(p.id);
    }
    sprites = visible.map((placed) => {
      const { art, rect } = drawn.get(placed.id)!;
      const dragging = dragged.has(placed.id);
      // Quadros de fora e tapetes ficam embaixo da sombra: escurecem com ela.
      const shaded = outside(placed) || isFloorItem(placed);
      return {
        id: placed.id,
        art,
        rect,
        alpha: dragging ? DRAG_ALPHA : coveringIds.has(placed.id) ? COVER_ALPHA : 1,
        tint:
          dragging && !selection?.valid
            ? INVALID_TINT
            : dimmed(placed) && !shaded
              ? DIM_TINT
              : undefined,
        floor: isFloorItem(placed),
        wall: outside(placed),
      };
    });
    const objects = shown.filter(
      (p) => furnitureType(p.type).layer === 'object' && p.on === undefined,
    );
    wallIds = visible.filter(outside).map((p) => p.id);
    hungIds = new Map(
      visible
        .filter((p) => isWallItem(p) && !isDoor(p) && !outside(p))
        .map((p) => [p.id, itemEdges(p).map(wallId)]),
    );
    const doors = visible.filter(isDoor);
    doorIds = doors.map((p) => p.id);
    doorBoxes = doors.map((p) => wallBox(itemEdges(p)[0]!));
    floorIds = shown.filter(isFloorItem).map((p) => p.id);
    topIds = new Map(
      objects.map((base) => [
        base.id,
        itemsOn(shown, base.id)
          .sort((a, b) => a.x + a.y - (b.x + b.y))
          .map((p) => p.id),
      ]),
    );
    furnitureBoxes = objects.map(furnitureBox);
    objectIds = objects.map((p) => p.id);
    // Sentado: o que fica na frente do avatar (o braço de perto; de costas, o
    // encosto) vai de novo, igual ao assento, por cima dele. De costas, as
    // canelas ficam do outro lado do assento: vão antes dele. Deitado, a
    // coberta (e o que fica na frente da cabeça) vai por cima da cabeça.
    shownSeat = seatedKey();
    const seatItem = sitting && visible.find((p) => p.id === sitting.id);
    const under = seatItem && sprites.find((s) => s.id === seatItem.id);
    const coverArt =
      seatItem &&
      under &&
      (sitting.bed
        ? furnitureLying(seatItem.type, seatItem.direction).cover
        : furnitureSeatCover(seatItem.type, seatItem.direction));
    const cover = under && coverArt ? { ...under, id: SEAT_COVER_ID, art: coverArt } : null;
    coverDrawn = cover !== null;
    legsBefore = under && !sitting.bed && facesAway(sitting.direction) ? under.id : null;
    lyingIn = under && sitting.bed ? under.id : null;
    view?.setFurniture(cover ? [...sprites, cover] : sprites);
    updateDepth(true);
    if (!selection) {
      view?.setHighlight([], 'selected');
    } else {
      const kind = selection.grab === null ? 'selected' : selection.valid ? 'valid' : 'invalid';
      const { preview } = selection;
      view?.setHighlight(occupiedTiles(preview), kind, {
        outlineOnly: isFloorItem(preview),
        lift: furnitureLift(preview, shown),
        ...(isWallItem(preview) ? { wall: preview.direction === 0 ? 0 : 1 } : {}),
      });
    }
    drawWorks();
  };

  /** Piso, paredes de fora e paredes de dentro (estas voltam para a ordem com os móveis). */
  const drawSurfaces = () => {
    view?.setSurfaces(roomSurfaces(shownRoom(), surfaceChoice));
    if (drawWalls()) updateDepth(true);
  };
  /** Na obra: as guias entre os tiles, e em vermelho os tiles sem caminho até a entrada. */
  const drawWorks = () => {
    const plan = renovation?.kind === 'obra' ? renovation.draft.room : null;
    view?.setGuides(plan ? edgeGuides(plan) : []);
    if (plan) view?.setHighlight(closedTiles(plan), 'invalid');
  };

  /** Trecho de parede de fora desenhado no ponto de mundo. */
  const outerWallAt = (world: Point): Edge | null =>
    outerEdges.find((edge) => hitsWall(edge, WALL_ART_HEIGHT, world)) ?? null;
  /** Trecho de parede desenhado no ponto de mundo: as de dentro, da frente para trás, e depois as de fora. */
  const wallAtPoint = (world: Point): Edge | null => {
    const rank = new Map(lastOrder.map((id, i) => [id, i]));
    const inner = [...shownWalls]
      .sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0))
      .find((w) => hitsWall(w.edge, w.height, world, w.opening));
    if (inner) return inner.edge;
    return outerWallAt(world);
  };
  /**
   * Põe (ou tira) no rascunho o escolhido, no tile ou trecho de parede do ponto
   * de mundo; na obra, levanta ou derruba a parede da linha entre os tiles.
   */
  const paintAt = (world: Point): boolean => {
    if (!renovation?.tool) return false;
    const { tool, draft } = renovation;
    let next: Home | null = null;
    if (tool.kind === 'obra') {
      // Vão e entrada: uma mudança por toque (arrastar não abre e fecha vários).
      const once = tool.id === 'vao' || tool.id === 'entrada';
      if (once && renovation.strokeStart && renovation.strokeStart !== draft) return false;
      let plan: Room | null = null;
      if (tool.id === 'entrada') {
        const edge = outerWallAt(world);
        plan = edge && moveEntrance(draft.room, edge);
      } else {
        const edge = edgeNear(draft.room, world);
        if (edge && tool.id === 'vao') {
          plan = setOpening(draft.room, edge, edgeKind(draft.room, edge) !== 'opening');
        } else if (edge) {
          plan = setInnerWall(draft.room, edge, tool.id === 'levantar');
        }
      }
      if (plan && plan !== draft.room) next = { ...draft, room: plan };
    } else {
      const edge = tool.kind === 'parede' ? wallAtPoint(world) : null;
      const finishes =
        tool.kind === 'piso'
          ? setFloor(draft.room, draft.finishes, worldToTile(world), tool.id)
          : edge && setWall(draft.room, draft.finishes, edge, tool.id);
      if (finishes && finishes !== draft.finishes) next = { ...draft, finishes };
    }
    if (!next) return false;
    renovation.draft = next;
    return true;
  };
  /** Pincelada do último ponto até `point` (px da tela), tile por tile. */
  const paintTo = (point: Point) => {
    if (!renovation) return;
    const world = screenToWorld(camera, point);
    const from = renovation.last ?? world;
    const steps = Math.max(1, Math.ceil(distance(from, world) / PAINT_STEP));
    let changed = false;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const step = { x: from.x + (world.x - from.x) * t, y: from.y + (world.y - from.y) * t };
      changed = paintAt(step) || changed;
    }
    renovation.last = world;
    if (changed) {
      drawSurfaces();
      drawWorks();
      emit();
    }
  };
  /** Fecha a reforma: piso e paredes voltam a ser os gravados, e os móveis e o avatar voltam. */
  const closeRenovation = () => {
    renovation = null;
    drawSurfaces();
    view?.setAvatarVisible(true);
    render();
    emit();
  };

  /** Móvel desenhado no ponto da tela (o da frente ganha; uma parede na frente tampa). */
  const hit = (point: Point): string | null => {
    const world = screenToWorld(camera, point);
    const byId = new Map(sprites.map((s) => [s.id, s]));
    const walls = new Map(shownWalls.map((w) => [w.id, w]));
    for (const id of [...lastOrder].reverse()) {
      const wall = walls.get(id);
      if (wall && hitsWall(wall.edge, wall.height, world, wall.opening)) return null;
      const sprite = byId.get(id);
      if (sprite && !coveringIds.has(id) && hitFurniture(world, [sprite])) return id;
    }
    return null;
  };

  /**
   * Vão de parede de dentro desenhado no ponto da tela: a porta dele, ou o
   * trecho de parede inteiro (o buraco, a verga e os lados). Null se outra
   * coisa está na frente (um móvel, um quadro, outra parede).
   */
  const doorAt = (point: Point): Edge | null => {
    const world = screenToWorld(camera, point);
    const byId = new Map(sprites.map((s) => [s.id, s]));
    const walls = new Map(shownWalls.map((w) => [w.id, w]));
    for (const id of [...lastOrder].reverse()) {
      const wall = walls.get(id);
      if (wall) {
        if (wall.opening && hitsWall(wall.edge, wall.height, world)) return wall.edge;
        if (hitsWall(wall.edge, wall.height, world, wall.opening)) return null;
        continue;
      }
      const sprite = byId.get(id);
      if (!sprite || coveringIds.has(id) || !hitFurniture(world, [sprite])) continue;
      const door = doorIds.includes(id) ? layout.placed.find((p) => p.id === id) : undefined;
      const edge = door && itemEdges(door)[0]!;
      return edge && !isOuterEdge(edge) ? edge : null;
    }
    return null;
  };
  /** Atravessa o vão e para no tile do outro lado (`throughDoor`). */
  const walkThrough = (edge: Edge) => {
    const from = walker.pathStart;
    const target = throughDoor(room, edge, from, pathFromHere);
    if (!target) {
      showMessage('Tem móvel no caminho dessa porta.');
      return;
    }
    if (sameTile(target.tile, walker.destination)) return;
    seat = null;
    walker.follow(target.path);
    marker = target.tile;
  };

  /** Vai sentar no `tile` do assento `item`: anda até a frente dele (ou um lado) e senta. */
  const sitOn = (item: PlacedFurniture, tile: Tile) => {
    if (seat?.id === item.id && sameTile(seat.tile, tile) && sameTile(walker.destination, tile)) {
      return;
    }
    const path = pathToSeat(walker.pathStart, tile, item.direction, isWalkable, step);
    if (!path) {
      showMessage('Não tem como chegar nesse lugar.');
      return;
    }
    seat = {
      id: item.id,
      tile,
      direction: item.direction,
      height: furnitureSeat(item.type),
      bed: false,
    };
    walker.follow(path);
    marker = tile;
  };
  /** Vai deitar na cama `item`: anda até o lado dela e deita com a cabeça no travesseiro. */
  const lieOn = (item: PlacedFurniture) => {
    const { head } = bedTiles(item);
    if (seat?.id === item.id && sameTile(walker.destination, head)) return;
    const path = pathToBed(walker.pathStart, head, item.direction, isWalkable, step);
    if (!path) {
      showMessage('Não tem como chegar nessa cama.');
      return;
    }
    seat = { id: item.id, tile: head, direction: item.direction, height: 0, bed: true };
    walker.follow(path);
    marker = head;
  };
  /**
   * Sai do assento: sentado, dá um passo para fora (a frente primeiro);
   * deitado, sai da cama pelo lado; indo sentar ou deitar, para.
   */
  const standUp = () => {
    if (!seat) return;
    const { tile, direction, bed } = seat;
    const wasSeated = seated();
    seat = null;
    if (wasSeated && bed) {
      const exit = bedExit(tile, direction, isWalkable, step);
      if (exit) walker.follow(exit);
    } else if (wasSeated) {
      const exit = seatExit(tile, direction, isWalkable, step);
      if (exit) walker.follow([exit]);
    } else {
      walker.follow([]);
      marker = null;
    }
  };

  // Regras de onde o móvel pode ficar: as da sala (shared) e não em cima do avatar.
  const avatarTiles = () => {
    const { x, y } = walker.position;
    return [{ x: Math.round(x), y: Math.round(y) }, walker.pathStart];
  };
  const isFreeOfAvatar = (tile: Tile) => !avatarTiles().some((t) => sameTile(t, tile));
  /**
   * Tapete pode ficar embaixo do avatar; o item em cima de um tampo e o quadro
   * na parede não encostam nele.
   */
  const fits = (candidate: PlacedFurniture) =>
    canPlace(room, layout.placed, candidate) &&
    (furnitureType(candidate.type).layer !== 'object' ||
      candidate.on !== undefined ||
      occupiedTiles(candidate).every(isFreeOfAvatar));
  /** Tampos onde o item arrastado pode encaixar, da frente para trás. */
  const topsFor = (id: string): TopSurface[] => {
    const rank = new Map(lastOrder.map((other, i) => [other, i]));
    return layout.placed
      .filter((p) => p.id !== id && p.on === undefined && furnitureType(p.type).hasTop)
      .sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0))
      .map((base) => ({ base, lift: furnitureSurface(base.type) * ART_SCALE }));
  };

  /** Grava a mudança e refaz o caminho do avatar se um móvel entrou na frente. */
  const commit = (next: RoomLayout) => {
    layout = next;
    saveLayout(layout);
    updateBlocked();
    // O assento (ou a cama) saiu do lugar (guardado, girado, a obra passou): o avatar fica de pé.
    if (seat) {
      const { id, tile, direction, bed } = seat;
      const item = layout.placed.find((p) => p.id === id);
      const still =
        item?.direction === direction &&
        (bed
          ? sameTile(bedTiles(item).head, tile)
          : occupiedTiles(item).some((t) => sameTile(t, tile)));
      if (!still) seat = null;
    }
    if (walker.isWalking) {
      const path = !seat
        ? findPath(walker.pathStart, walker.destination, isWalkable, step)
        : seat.bed
          ? pathToBed(walker.pathStart, seat.tile, seat.direction, isWalkable, step)
          : pathToSeat(walker.pathStart, seat.tile, seat.direction, isWalkable, step);
      walker.follow(path ?? []);
      if (!path) {
        marker = null;
        seat = null;
      }
    }
  };
  const commitWallet = (next: Wallet) => {
    wallet = withTestMoney(next, testMoney);
    saveWallet(testMoney ? { ...next, money: saved.money } : next);
  };
  const placedNow = (id: string) => layout.placed.find((p) => p.id === id) ?? null;

  const select = (id: string) => {
    const placed = placedNow(id);
    if (!placed) return;
    // Pegar o assento do avatar: ele levanta antes.
    if (seat?.id === id) standUp();
    selection = { id, preview: placed, grab: null, valid: true };
    render();
    emit();
  };
  const deselect = () => {
    if (!selection) return;
    selection = null;
    render();
    emit();
  };
  const startDrag = (point: Point) => {
    if (!selection) return;
    const world = screenToWorld(camera, point);
    const anchor = isWallItem(selection.preview)
      ? wallSpot(selection.preview)
      : tileToWorld(selection.preview);
    const lift = furnitureLift(selection.preview, layout.placed);
    selection.grab = { x: world.x - anchor.x, y: world.y - (anchor.y - lift) };
    selection.valid = true;
    render();
  };

  let width = host.clientWidth;
  let height = host.clientHeight;
  let camera = fitCamera(room, width, height);
  let limits = zoomLimits(camera.zoom);
  /** Enquanto o jogador não mexer na câmera, ela sempre enquadra a sala inteira. */
  let userMovedCamera = false;

  const moveCamera = (next: Camera) => {
    userMovedCamera = true;
    camera = clampCamera(next, room, width, height);
    view?.setCamera(camera);
  };

  let frames = 0;
  let elapsed = 0;

  /** Abre e fecha as portas conforme o avatar anda; troca só o desenho das que mudaram. */
  const updateDoors = (dtMs: number) => {
    const steps = walker.nextSteps;
    const at = walker.position;
    for (const door of layout.placed) {
      if (!isDoor(door)) continue;
      const before = doorStates.get(door.id) ?? CLOSED_DOOR;
      const after = updateDoor(before, itemEdges(door)[0]!, steps, at, dtMs);
      if (after === before) continue;
      doorStates.set(door.id, after);
      const count = furnitureFrameCount(door.type);
      const frame = doorFrame(after, count);
      if (frame === doorFrame(before, count) || selection?.grab) continue;
      const sprite = sprites.find((s) => s.id === door.id);
      if (!sprite) continue;
      sprite.art = furnitureFrame(door.type, frame);
      view?.setFurnitureArt(door.id, sprite.art);
    }
  };

  // Desenho do avatar: vira para onde anda e alterna os passos; parado, fica virado.
  const avatarImages = new Map<string, AvatarImage>();
  /** A cabeça deitada, de frente e de costas. */
  const lyingHeads = new Map<boolean, { image: AvatarImage; center: AvatarPoint }>();
  const lyingHead = (back: boolean) => {
    let head = lyingHeads.get(back);
    if (!head) {
      head = composeLyingHead(look, back);
      lyingHeads.set(back, head);
    }
    return head;
  };
  let facing: Facing = { view: 'frente', mirrored: false };
  let walkingMs = 0;
  let shownAvatar = '';
  const updateAvatar = (dtMs: number) => {
    const heading = walker.heading;
    const sitting = seated();
    // Deitado: só a cabeça, olhando para cima no travesseiro (o corpo está na coberta da cama).
    if (sitting?.bed) {
      const shown = `deitado|${sitting.direction}`;
      if (!view || shown === shownAvatar) return;
      shownAvatar = shown;
      const back = sitting.direction >= 2;
      const head = lyingHead(back);
      view.setAvatarArt({
        image: head.image,
        mirrored: sitting.direction % 2 === 1,
        feet: head.center,
        shadow: false,
        legs: null,
      });
      return;
    }
    if (heading) {
      facing = facingFor(heading.x, heading.y, facing);
      walkingMs += dtMs;
    } else {
      walkingMs = 0;
    }
    // Sentado, fica virado para a frente do assento.
    if (sitting) {
      const front = seatFacing(sitting.direction);
      facing = facingFor(front.x, front.y, facing);
    }
    const pose = heading ? walkPose(walkingMs) : sitting ? 'sentado' : 'parado';
    const key = `${facing.view}|${pose}`;
    // Sentado, o quadril fica na altura do assento (o desenho desce ou sobe até ele).
    const hips = AVATAR_ART.hips[facing.view];
    const feet = sitting ? { x: hips.x, y: hips.y + sitting.height } : AVATAR_ART.feet;
    const shown = `${key}|${facing.mirrored}|${feet.y}`;
    if (!view || shown === shownAvatar) return;
    shownAvatar = shown;
    const imageOf = (part?: AvatarPart) => {
      const id = part ? `${key}|${part}` : key;
      let image = avatarImages.get(id);
      if (!image) {
        image = composeAvatar(look, facing.view, pose, part);
        avatarImages.set(id, image);
      }
      return image;
    };
    // Sentado de costas, as canelas vão à parte, antes do assento, e o corpo
    // depois (cada parte com o contorno dela).
    const split = sitting !== null && facesAway(sitting.direction);
    view.setAvatarArt({
      image: imageOf(split ? 'corpo' : undefined),
      mirrored: facing.mirrored,
      feet,
      shadow: !sitting,
      legs: split ? imageOf('canelas') : null,
    });
  };

  /** Deitado: o ponto do mundo onde fica o meio da cabeça, no travesseiro da cama. */
  const headOnPillow = (): Point | null => {
    const bed = lying();
    const item = bed && placedNow(bed.id);
    if (!item) return null;
    const { art, head } = furnitureLying(item.type, item.direction);
    const rect = furnitureRect(item, art);
    const { image, center } = lyingHead(item.direction >= 2);
    // Espelhada, a imagem fica do outro lado do meio dela.
    const cx = rect.mirrored ? image.width - center.x : center.x;
    const x = rect.mirrored ? art.width - head.x : head.x;
    // O canto da imagem cai num pixel da cama: a cabeça fica no mesmo grid dela.
    const left = Math.round(x - cx);
    const top = Math.round(head.y - center.y);
    return {
      x: rect.x + (left + cx) * ART_SCALE,
      y: rect.y + (top + center.y) * ART_SCALE,
    };
  };

  const onFrame = (dtMs: number) => {
    walker.update(dtMs);
    updateAvatar(dtMs);
    if (!renovation) updateDoors(dtMs);
    if (!walker.isWalking) marker = null;
    view?.setAvatar(headOnPillow() ?? tileToWorld(walker.position));
    view?.setMarker(renovation ? null : marker);
    // O avatar mudou de cômodo (as paredes que tampam o novo abaixam), ou
    // sentou ou levantou (o que tampa ele sentado entra ou sai).
    if (focusArea() !== shownFocus || seatedKey() !== shownSeat) render();
    else updateDepth();

    frames++;
    elapsed += dtMs;
    if (elapsed >= 500) {
      onStats?.({ fps: Math.round((frames * 1000) / elapsed) });
      frames = 0;
      elapsed = 0;
    }
  };

  view = await createView({ host, room, width, height, camera, onFrame });
  drawSurfaces();
  view.setAvatar(tileToWorld(walker.position));
  updateAvatar(0);
  render();

  const stopGestures = listenGestures(host, {
    onTap: (point) => {
      if (renovation) {
        // Na aba da parede, tocar no piso de um cômodo baixa as paredes na frente dele.
        const zone = zoneAt(worldToTile(screenToWorld(camera, point)));
        if (renovation.kind === 'parede' && zone !== null && zone !== renovation.focus) {
          renovation.focus = zone;
          render();
          showMessage(
            shownWalls.some((w) => w.height < WALL_ART_HEIGHT)
              ? 'Paredes na frente do cômodo baixas.'
              : 'Paredes de dentro levantadas.',
          );
          return;
        }
        // Com um acabamento escolhido, encostar no piso ou na parede já pinta (onPress).
        if (!renovation.tool) showMessage('Escolha um piso ou uma parede embaixo.');
        return;
      }
      // Tocar na porta (ou no vão) de uma parede de dentro leva para o outro lado dela.
      const door = selection ? null : doorAt(point);
      if (door) {
        walkThrough(door);
        return;
      }
      // Tocar no tapete ou na porta da entrada é tocar no piso; só o toque longo
      // pega o tapete e a porta.
      const touched = hit(point);
      const walkOver =
        touched !== null && (floorIds.includes(touched) || doorIds.includes(touched));
      const id = walkOver && touched !== selection?.id ? null : touched;
      if (selection) {
        // Com um móvel selecionado, tocar fora dele termina; em outro, troca.
        if (id && id !== selection.id) select(id);
        else if (!id) deselect();
        return;
      }
      const world = screenToWorld(camera, point);
      // Tocar na cadeira ou no sofá (ou no piso dele) senta; no sofá, no lugar mais
      // perto. Tocar na cama deita.
      const item = id ? placedNow(id) : null;
      if (item && isSeat(item)) {
        sitOn(item, seatTileNear(item, world, furnitureSeat(item.type) * ART_SCALE));
        return;
      }
      if (item && isBed(item)) {
        lieOn(item);
        return;
      }
      if (id) {
        showMessage('Toque e segure o móvel para mexer nele.');
        return;
      }
      const tile = worldToTile(world);
      const seatHere = layout.placed.find(
        (p) => isSeat(p) && occupiedTiles(p).some((t) => sameTile(t, tile)),
      );
      if (seatHere) {
        sitOn(seatHere, tile);
        return;
      }
      const bedHere = layout.placed.find(
        (p) => isBed(p) && occupiedTiles(p).some((t) => sameTile(t, tile)),
      );
      if (bedHere) {
        lieOn(bedHere);
        return;
      }
      if (sameTile(tile, walker.destination)) return;
      // Tile bloqueado, fora da sala ou sem caminho: o avatar não sai do lugar.
      const path = pathFromHere(tile);
      if (!path) return;
      seat = null;
      walker.follow(path);
      marker = tile;
    },
    onPan: (dx, dy) => moveCamera(panCamera(camera, dx, dy)),
    onZoom: (center, factor) => moveCamera(zoomCameraAt(camera, center, factor, limits)),
    onPress: (point) => {
      if (renovation) {
        // Com um acabamento escolhido, um dedo pinta (dois dedos movem a câmera). Fora
        // do piso (ou da parede), um dedo move a câmera.
        if (!renovation.tool) return false;
        const world = screenToWorld(camera, point);
        const { tool } = renovation;
        const onTarget =
          tool.kind === 'parede'
            ? wallAtPoint(world) !== null
            : tool.kind === 'obra' && tool.id === 'entrada'
              ? outerWallAt(world) !== null
              : isInsideRoom(room, worldToTile(world));
        if (!onTarget) return false;
        renovation.strokeStart = renovation.draft;
        renovation.last = null;
        paintTo(point);
        return 'paint';
      }
      // Encostar no móvel selecionado já arrasta, sem esperar o toque longo.
      if (!selection || hit(point) !== selection.id) return false;
      startDrag(point);
      return true;
    },
    onLongPress: (point) => {
      if (renovation) return false;
      const id = hit(point);
      if (!id) return false;
      navigator.vibrate?.(15);
      select(id);
      startDrag(point);
      return true;
    },
    onDrag: (point) => {
      if (renovation) {
        if (renovation.strokeStart) paintTo(point);
        return;
      }
      if (!selection?.grab) return;
      const world = screenToWorld(camera, point);
      const anchor = { x: world.x - selection.grab.x, y: world.y - selection.grab.y };
      const { preview } = selection;
      const next = isWallItem(preview)
        ? wallTarget(preview, anchor, room)
        : dropTarget(preview, anchor, topsFor(selection.id));
      if (sameTile(next, preview) && next.on === preview.on && next.direction === preview.direction)
        return;
      selection.preview = next;
      selection.valid = fits(next);
      render();
    },
    onDragEnd: (point) => {
      if (renovation) {
        // Pincelada interrompida (segundo dedo): desfaz só ela.
        const start = renovation.strokeStart;
        renovation.strokeStart = null;
        renovation.last = null;
        if (!point && start && start !== renovation.draft) {
          renovation.draft = start;
          drawSurfaces();
          emit();
        }
        return;
      }
      if (!selection?.grab) return;
      const current = placedNow(selection.id);
      const { preview } = selection;
      const moved =
        current !== null &&
        (!sameTile(current, preview) ||
          current.on !== preview.on ||
          current.direction !== preview.direction);
      if (point && moved) {
        const next = fits(preview) ? putFurniture(room, layout, preview) : null;
        if (next) commit(next);
        else showMessage('Aí não cabe. O móvel voltou para onde estava.');
      }
      selection.grab = null;
      selection.preview = placedNow(selection.id) ?? preview;
      selection.valid = true;
      render();
    },
  });

  const resizeObserver = new ResizeObserver(() => {
    const newWidth = host.clientWidth;
    const newHeight = host.clientHeight;
    if (newWidth === 0 || newHeight === 0) return;
    if (newWidth === width && newHeight === height) return;

    const fit = fitCamera(room, newWidth, newHeight);
    limits = zoomLimits(fit.zoom);
    if (userMovedCamera) {
      // Mantém no centro da tela o mesmo ponto da sala e o mesmo zoom.
      const center = screenToWorld(camera, { x: width / 2, y: height / 2 });
      const zoom = Math.min(Math.max(camera.zoom, limits.min), limits.max);
      camera = clampCamera(
        { zoom, x: newWidth / 2 - center.x * zoom, y: newHeight / 2 - center.y * zoom },
        room,
        newWidth,
        newHeight,
      );
    } else {
      camera = fit;
    }
    width = newWidth;
    height = newHeight;
    view?.resize(width, height);
    view?.setCamera(camera);
  });
  resizeObserver.observe(host);

  return {
    getState: () => uiState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    placeStored: (id) => {
      const item = layout.stored.find((s) => s.id === id);
      if (!item) return;
      const center = { x: Math.floor(room.width / 2), y: Math.floor(room.depth / 2) };
      // Tapete e quadro não encostam no avatar: qualquer lugar livre serve.
      const anywhere = furnitureType(item.type).layer !== 'object';
      for (const direction of [0, 1] as const) {
        const spot = findFreeSpot(
          room,
          layout.placed,
          { ...item, direction },
          center,
          anywhere ? undefined : isFreeOfAvatar,
        );
        const next = spot && putFurniture(room, layout, { id, ...spot, direction });
        if (next) {
          commit(next);
          select(id);
          showMessage('Arraste o móvel para mudar de lugar.');
          return;
        }
      }
      const { mount, layer } = furnitureType(item.type);
      showMessage(
        layer !== 'wall' || mount === 'wall'
          ? 'Não tem espaço livre na casa.'
          : mount === 'opening'
            ? 'Todos os vãos já têm porta.'
            : 'Não tem parede de fora livre.',
      );
    },
    buy: (typeId) => {
      const result = buyFurniture(layout, wallet, typeId);
      if (!result) {
        showMessage('Dinheiro não dá para este item.');
        return;
      }
      commit(result.layout);
      commitWallet(result.wallet);
      const { name, stars, price } = furnitureType(typeId);
      showMessage(
        `Comprou ${name} ${'★'.repeat(stars)} por ${formatMoney(price)}. Está no inventário.`,
      );
    },
    sell: (id) => {
      const item = [...layout.placed, ...layout.stored].find((f) => f.id === id);
      if (!item || (selection?.id === id && selection.grab)) return;
      const carried = itemsOn(layout.placed, id).length > 0;
      const result = sellFurniture(layout, wallet, id);
      if (!result) return;
      if (selection?.id === id) selection = null;
      commit(result.layout);
      commitWallet(result.wallet);
      render();
      const { name, stars } = furnitureType(item.type);
      showMessage(
        `Vendeu ${name} ${'★'.repeat(stars)} por ${formatMoney(result.value)}.` +
          (carried ? ' O que estava em cima foi guardado.' : ''),
      );
    },
    rotateSelected: () => {
      if (!selection || selection.grab) return;
      const current = placedNow(selection.id);
      if (!current) return;
      if (isDoor(current)) {
        showMessage('A porta fica no vão. Arraste para outro vão.');
        return;
      }
      if (isWallItem(current)) {
        // Na parede, girar é ir para a outra parede do canto, ou para a do outro lado.
        for (const moved of wallTurns(current)) {
          const next = fits(moved) ? putFurniture(room, layout, moved) : null;
          if (!next) continue;
          commit(next);
          selection.preview = moved;
          render();
          return;
        }
        showMessage('Na outra parede não cabe. Arraste o item antes.');
        return;
      }
      // Gira 90° por vez; se a próxima posição não cabe, tenta a seguinte
      // (de costas ocupa os mesmos tiles que de frente).
      for (const direction of nextDirections(furnitureType(current.type), current.direction)) {
        const rotated: PlacedFurniture = { ...current, direction };
        const next = fits(rotated) ? putFurniture(room, layout, rotated) : null;
        if (next) {
          commit(next);
          selection.preview = rotated;
          render();
          return;
        }
      }
      showMessage('Girado não cabe aqui. Mova o móvel antes.');
    },
    storeSelected: () => {
      if (!selection || selection.grab) return;
      const carried = itemsOn(layout.placed, selection.id).length > 0;
      const next = storeFurniture(layout, selection.id);
      if (!next) return;
      commit(next);
      selection = null;
      render();
      emit();
      if (carried) showMessage('O que estava em cima foi guardado junto.');
    },
    deselect,
    startRenovation: () => {
      if (renovation || selection?.grab) return;
      selection = null;
      marker = null;
      renovation = {
        draft: home(),
        kind: 'piso',
        tool: null,
        focus: null,
        strokeStart: null,
        last: null,
      };
      view?.setAvatarVisible(false);
      render();
      emit();
      showMessage('Pinte com um dedo. Dois dedos movem a câmera.');
    },
    setRenovationKind: (kind) => {
      if (!renovation || renovation.kind === kind) return;
      renovation.kind = kind;
      if (renovation.tool?.kind !== kind) renovation.tool = null;
      render();
      emit();
    },
    chooseFinish: (tool) => {
      if (!renovation) return;
      renovation.tool = tool;
      emit();
    },
    cancelRenovation: () => {
      if (renovation) closeRenovation();
    },
    finishRenovation: () => {
      if (!renovation) return;
      const { draft } = renovation;
      const { area, walls, removed, built, demolished, doors, cost } = homeEstimate(home(), draft);
      if (area + walls + removed + built + demolished + doors === 0) {
        closeRenovation();
        return;
      }
      if (closedTiles(draft.room).length > 0) {
        showMessage(
          'Tem cômodo sem passagem até a entrada (em vermelho). Derrube uma parede dele.',
        );
        return;
      }
      const result = renovateHome(wallet, home(), draft);
      if (!result) {
        showMessage(`Dinheiro não dá: a reforma custa ${formatMoney(cost)}.`);
        return;
      }
      let displaced = 0;
      if (result.home.room !== room) {
        room = result.home.room;
        savePlan(room);
        // Móvel onde a obra passou (parede no meio, quadro em parede derrubada) vai para o inventário.
        const kept = sanitizeLayout(room, layout);
        displaced = kept.stored.length - layout.stored.length;
        commit(kept);
      }
      finishes = result.home.finishes;
      saveFinishes(finishes);
      commitWallet(result.wallet);
      closeRenovation();
      const done =
        result.cost > 0
          ? `Reforma concluída por ${formatMoney(result.cost)}.`
          : 'Reforma concluída.';
      const stored =
        displaced === 1
          ? ' 1 móvel voltou para o inventário.'
          : displaced > 1
            ? ` ${displaced} móveis voltaram para o inventário.`
            : '';
      showMessage(done + stored);
    },
    setLook: (next) => {
      look = sanitizeLook(next);
      saveLook(look);
      avatarImages.clear();
      lyingHeads.clear();
      shownAvatar = '';
      updateAvatar(0);
      emit();
    },
    destroy: () => {
      if (messageTimer) clearTimeout(messageTimer);
      listeners.clear();
      resizeObserver.disconnect();
      stopGestures();
      view?.destroy();
      view = null;
    },
  };
}
