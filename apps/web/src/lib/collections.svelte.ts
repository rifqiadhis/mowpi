import { SvelteMap } from 'svelte/reactivity';
import type { Collection, SavedRequest } from '@mowpi/shared';
import { db, uid } from './db';
import { applySnapshot, snapshotRequest } from './snapshot';

export interface CollectionTreeNode {
	id: string;
	name: string;
	kind: 'folder' | 'request';
	parentId: string | null;
	children: CollectionTreeNode[];
	updatedAt: number;
}

class CollectionsStore {
	collections = $state<Collection[]>([]);
	savedRequests = $state<SavedRequest[]>([]);
	selectedId = $state<string | null>(null);
	currentId = $state<string | null>(null);
	dragId = $state<string | null>(null);
	dragOverId = $state<string | null>(null);
	loaded = $state(false);

	async load() {
		[this.collections, this.savedRequests] = await Promise.all([
			db.collections.toArray(),
			db.savedRequests.toArray()
		]);
		this.loaded = true;
	}

	tree = $derived(buildTree(this.collections, this.savedRequests));

	get selected(): CollectionTreeNode | null {
		return findNode(this.tree, this.selectedId) ?? null;
	}

	select(id: string | null) {
		this.selectedId = id;
	}

	async createFolder(parentId: string | null = null, name = 'New Folder') {
		const folder: Collection = {
			id: uid(),
			name,
			parentId,
			createdAt: Date.now(),
			updatedAt: Date.now()
		};
		await db.collections.add(folder);
		this.collections = [...this.collections, folder];
		this.selectedId = folder.id;
		return folder.id;
	}

	async rename(id: string, name: string) {
		await Promise.all([
			db.collections.update(id, { name, updatedAt: Date.now() }),
			db.savedRequests.update(id, { name, updatedAt: Date.now() })
		]);
		this.collections = this.collections.map((c) =>
			c.id === id ? { ...c, name, updatedAt: Date.now() } : c
		);
		this.savedRequests = this.savedRequests.map((r) =>
			r.id === id ? { ...r, name, updatedAt: Date.now() } : r
		);
	}

	async remove(id: string) {
		const node = findNode(this.tree, id);
		const ids = node ? collectIds(node) : [id];
		const folderIds = ids.filter((i) => this.collections.some((c) => c.id === i));
		const requestIds = ids.filter((i) => this.savedRequests.some((r) => r.id === i));
		await Promise.all([
			db.collections.bulkDelete(folderIds),
			db.savedRequests.bulkDelete(requestIds)
		]);
		this.collections = this.collections.filter((c) => !folderIds.includes(c.id));
		this.savedRequests = this.savedRequests.filter((r) => !requestIds.includes(r.id));
		if (this.selectedId && ids.includes(this.selectedId)) this.selectedId = null;
		if (this.currentId && requestIds.includes(this.currentId)) this.currentId = null;
	}

	startDrag(id: string) {
		this.dragId = id;
	}

	endDrag() {
		this.dragId = null;
		this.dragOverId = null;
	}

	async duplicate(id: string) {
		const folder = this.collections.find((c) => c.id === id);
		if (folder) {
			const idMap = new SvelteMap<string, string>();
			await duplicateFolder(folder, idMap, this.collections, this.savedRequests);
			await this.reload();
			this.selectedId = idMap.get(id) ?? null;
			return;
		}
		const req = this.savedRequests.find((r) => r.id === id);
		if (req) {
			const copy: SavedRequest = {
				...req,
				id: uid(),
				name: `${req.name} (copy)`,
				updatedAt: Date.now()
			};
			await db.savedRequests.add(copy);
			this.savedRequests = [...this.savedRequests, copy];
			this.selectedId = copy.id;
		}
	}

	async move(id: string, newParentId: string | null) {
		if (this.collections.some((c) => c.id === id)) {
			const subtree = findNode(this.tree, id);
			if (subtree && newParentId && collectIds(subtree).includes(newParentId)) {
				return;
			}
			await db.collections.update(id, { parentId: newParentId, updatedAt: Date.now() });
			this.collections = this.collections.map((c) =>
				c.id === id ? { ...c, parentId: newParentId, updatedAt: Date.now() } : c
			);
		} else {
			await db.savedRequests.update(id, { collectionId: newParentId, updatedAt: Date.now() });
			this.savedRequests = this.savedRequests.map((r) =>
				r.id === id ? { ...r, collectionId: newParentId, updatedAt: Date.now() } : r
			);
		}
	}

	async saveCurrentRequest(name: string, parentId: string | null = null) {
		const snapshot = snapshotRequest();
		if (this.currentId && this.savedRequests.some((r) => r.id === this.currentId)) {
			const id = this.currentId;
			await db.savedRequests.update(id, {
				name,
				collectionId: parentId,
				request: snapshot,
				updatedAt: Date.now()
			});
			this.savedRequests = this.savedRequests.map((r) =>
				r.id === id
					? { ...r, name, collectionId: parentId, request: snapshot, updatedAt: Date.now() }
					: r
			);
			this.selectedId = id;
			return id;
		}
		return this.saveAsCurrentRequest(name, parentId);
	}

	save(): Promise<string | null> {
		if (!this.currentId || !this.savedRequests.some((r) => r.id === this.currentId)) {
			return Promise.resolve(null);
		}
		const req = this.savedRequests.find((r) => r.id === this.currentId)!;
		return this.saveCurrentRequest(req.name, req.collectionId);
	}

	async saveAsCurrentRequest(name: string, parentId: string | null = null) {
		const saved: SavedRequest = {
			id: uid(),
			collectionId: parentId,
			name,
			order: this.savedRequests.length,
			request: snapshotRequest(),
			updatedAt: Date.now()
		};
		await db.savedRequests.add(saved);
		this.savedRequests = [...this.savedRequests, saved];
		this.currentId = saved.id;
		this.selectedId = saved.id;
		return saved.id;
	}

	loadIntoBuilder(id: string) {
		const req = this.savedRequests.find((r) => r.id === id);
		if (!req) return;
		applySnapshot(req.request);
		this.selectedId = id;
		this.currentId = id;
	}

	newRequest(parentId: string | null = null) {
		this.selectedId = parentId;
		this.currentId = null;
		applySnapshot({
			method: 'GET',
			url: '',
			headers: [],
			params: [],
			bodyType: 'none',
			body: '',
			formData: [],
			urlEncoded: [],
			auth: { type: 'none' }
		});
	}

	async reload() {
		[this.collections, this.savedRequests] = await Promise.all([
			db.collections.toArray(),
			db.savedRequests.toArray()
		]);
	}
}

function buildTree(collections: Collection[], requests: SavedRequest[]): CollectionTreeNode[] {
	const nodes: Record<string, CollectionTreeNode> = {};
	for (const c of collections) {
		nodes[c.id] = {
			id: c.id,
			name: c.name,
			kind: 'folder',
			parentId: c.parentId,
			children: [],
			updatedAt: c.updatedAt
		};
	}
	const roots: CollectionTreeNode[] = [];
	for (const node of Object.values(nodes)) {
		const parent = node.parentId ? nodes[node.parentId] : null;
		(parent ? parent.children : roots).push(node);
	}
	for (const r of requests) {
		const node: CollectionTreeNode = {
			id: r.id,
			name: r.name,
			kind: 'request',
			parentId: r.collectionId,
			children: [],
			updatedAt: r.updatedAt
		};
		const parent = r.collectionId ? nodes[r.collectionId] : null;
		(parent ? parent.children : roots).push(node);
	}
	const sort = (list: CollectionTreeNode[]) => {
		list.sort((a, b) =>
			a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1
		);
		list.forEach((n) => sort(n.children));
	};
	sort(roots);
	return roots;
}

function findNode(nodes: CollectionTreeNode[], id: string | null): CollectionTreeNode | null {
	if (!id) return null;
	for (const n of nodes) {
		if (n.id === id) return n;
		const found = findNode(n.children, id);
		if (found) return found;
	}
	return null;
}

function collectIds(node: CollectionTreeNode): string[] {
	return [node.id, ...node.children.flatMap(collectIds)];
}

async function duplicateFolder(
	folder: Collection,
	idMap: Map<string, string>,
	collections: Collection[],
	requests: SavedRequest[]
) {
	const newId = uid();
	idMap.set(folder.id, newId);
	const newParentId = folder.parentId ? (idMap.get(folder.parentId) ?? folder.parentId) : null;
	await db.collections.add({
		...folder,
		id: newId,
		parentId: newParentId,
		name: `${folder.name} (copy)`,
		createdAt: Date.now(),
		updatedAt: Date.now()
	});
	const childFolders = collections.filter((c) => c.parentId === folder.id);
	for (const child of childFolders) {
		await duplicateFolder(child, idMap, collections, requests);
	}
	const childRequests = requests.filter((r) => r.collectionId === folder.id);
	for (const r of childRequests) {
		await db.savedRequests.add({
			...r,
			id: uid(),
			collectionId: newId,
			name: `${r.name} (copy)`,
			updatedAt: Date.now()
		});
	}
}

export const collectionsStore = new CollectionsStore();
