import Dexie, { type Table } from 'dexie';
import type { Collection, Environment, HistoryEntry, SavedRequest } from '@mowpi/shared';

export function uid(): string {
	return crypto.randomUUID();
}

class MowpiDB extends Dexie {
	collections!: Table<Collection, string>;
	savedRequests!: Table<SavedRequest, string>;
	environments!: Table<Environment, string>;
	history!: Table<HistoryEntry, string>;

	constructor() {
		super('mowpi');
		this.version(1).stores({
			collections: 'id, parentId, name',
			savedRequests: 'id, collectionId, name, order',
			environments: 'id, name, isActive',
			history: 'id, sentAt'
		});
	}
}

export const db = new MowpiDB();
