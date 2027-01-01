export type SquareType = 'habit' | 'one_off';
export type SquareStatus = 'open' | 'pending_approval' | 'filled';

export interface RulePlayer {
  id: number;
  droppedOut: boolean;
  swapsUsed: number;
}

export interface RuleSquare {
  id: number;
  ownerPlayerId: number;
  adopterPlayerId: number | null;
  rowIndex: number;
  colIndex: number;
  type: SquareType;
  status: SquareStatus;
  isActive: boolean;
}
