import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const id = () => integer('id').primaryKey({ autoIncrement: true });
const flag = (name: string, value = false) =>
  integer(name, { mode: 'boolean' }).notNull().default(value);
const boardId = () =>
  integer('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' });

export const boards = sqliteTable('boards', {
  id: id(),
  title: text('title').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  gridSize: integer('grid_size').notNull().default(5),
  isActive: flag('is_active', true),
  rewardSquare: text('reward_square').notNull(),
  rewardRow: text('reward_row').notNull(),
  rewardLine: text('reward_line').notNull(),
  rewardFullCard: text('reward_full_card').notNull(),
  createdAt: text('created_at').notNull()
});

export const columns = sqliteTable(
  'columns',
  {
    id: id(),
    boardId: boardId(),
    index: integer('index').notNull(),
    letter: text('letter').notNull(),
    themeName: text('theme_name').notNull(),
    isWildcard: flag('is_wildcard')
  },
  (t) => [uniqueIndex('columns_board_index').on(t.boardId, t.index)]
);

export const players = sqliteTable(
  'players',
  {
    id: id(),
    boardId: boardId(),
    rowIndex: integer('row_index').notNull(),
    name: text('name').notNull(),
    initial: text('initial').notNull(),
    avatarColor: text('avatar_color').notNull(),
    inviteToken: text('invite_token').notNull().unique(),
    isAdmin: flag('is_admin'),
    droppedOut: flag('dropped_out'),
    swapsUsed: integer('swaps_used').notNull().default(0)
  },
  (t) => [uniqueIndex('players_board_row').on(t.boardId, t.rowIndex)]
);

export const squares = sqliteTable(
  'squares',
  {
    id: id(),
    boardId: boardId(),
    ownerPlayerId: integer('owner_player_id')
      .notNull()
      .references(() => players.id),
    adopterPlayerId: integer('adopter_player_id').references(() => players.id),
    rowIndex: integer('row_index').notNull(),
    colIndex: integer('col_index').notNull(),
    title: text('title').notNull(),
    type: text('type', { enum: ['habit', 'one_off'] }).notNull(),
    weeklyTarget: integer('weekly_target').notNull().default(1),
    isActive: flag('is_active'),
    status: text('status', { enum: ['open', 'pending_approval', 'filled'] })
      .notNull()
      .default('open'),
    approvedByPlayerId: integer('approved_by_player_id').references(() => players.id),
    approvedAt: text('approved_at'),
    filledAt: text('filled_at'),
    rewardClaimed: flag('reward_claimed'),
    activatedAt: text('activated_at'),
    lastInactivityNudgeAt: text('last_inactivity_nudge_at')
  },
  (t) => [uniqueIndex('squares_board_cell').on(t.boardId, t.rowIndex, t.colIndex)]
);

export const logs = sqliteTable('logs', {
  id: id(),
  squareId: integer('square_id')
    .notNull()
    .references(() => squares.id, { onDelete: 'cascade' }),
  playerId: integer('player_id')
    .notNull()
    .references(() => players.id),
  loggedAt: text('logged_at').notNull(),
  isoWeek: text('iso_week').notNull()
});

export const rewardClaims = sqliteTable(
  'reward_claims',
  {
    id: id(),
    boardId: boardId(),
    tier: text('tier', { enum: ['row', 'column', 'diagonal', 'full_card'] }).notNull(),
    key: text('key').notNull(),
    label: text('label').notNull(),
    unlockedAt: text('unlocked_at').notNull(),
    claimed: flag('claimed'),
    claimedAt: text('claimed_at')
  },
  (t) => [uniqueIndex('reward_claims_board_key').on(t.boardId, t.key)]
);

export const pushSubscriptions = sqliteTable('push_subscriptions', {
  id: id(),
  playerId: integer('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: text('created_at').notNull()
});

/** Server-internal values such as the generated cookie signing secret. */
export const appMeta = sqliteTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
});
