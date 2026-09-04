import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

export interface ResolvedAddress {
	address: string;
	family: 4 | 6;
}

const blockedAddresses = new BlockList();
for (const [network, prefix] of [
	['0.0.0.0', 8],
	['10.0.0.0', 8],
	['100.64.0.0', 10],
	['127.0.0.0', 8],
	['169.254.0.0', 16],
	['172.16.0.0', 12],
	['192.0.0.0', 24],
	['192.0.2.0', 24],
	['192.168.0.0', 16],
	['198.18.0.0', 15],
	['198.51.100.0', 24],
	['203.0.113.0', 24],
	['224.0.0.0', 4]
] as const) {
	blockedAddresses.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of [
	['::', 128],
	['::1', 128],
	['::', 96],
	['64:ff9b:1::', 48],
	['100::', 64],
	['2001:2::', 48],
	['2001:db8::', 32],
	['fc00::', 7],
	['fe80::', 10],
	['ff00::', 8]
] as const) {
	blockedAddresses.addSubnet(network, prefix, 'ipv6');
}

function normalizeIpv4Mapped(address: string): string | null {
	const match = address.toLowerCase().match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
	if (match && isIP(match[1]) === 4) return match[1];

	const hexMatch = address.toLowerCase().match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
	if (!hexMatch) return null;
	const high = Number.parseInt(hexMatch[1], 16);
	const low = Number.parseInt(hexMatch[2], 16);
	return `${high >>> 8}.${high & 255}.${low >>> 8}.${low & 255}`;
}

export function isPublicAddress(address: string): boolean {
	const family = isIP(address);
	if (family === 4) {
		return !blockedAddresses.check(address, 'ipv4');
	}
	if (family !== 6) return false;

	const mapped = normalizeIpv4Mapped(address);
	if (mapped) return isPublicAddress(mapped);

	return !blockedAddresses.check(address, 'ipv6');
}

export async function resolvePublicHost(hostname: string): Promise<ResolvedAddress[]> {
	const normalizedHostname = hostname.replace(/^\[|\]$/g, '');
	if (
		normalizedHostname.toLowerCase() === 'localhost' ||
		normalizedHostname.toLowerCase().endsWith('.localhost')
	) {
		throw new Error('Private or local network targets are not allowed');
	}

	const literalFamily = isIP(normalizedHostname);
	const addresses = literalFamily
		? [{ address: normalizedHostname, family: literalFamily as 4 | 6 }]
		: await lookup(normalizedHostname, { all: true, verbatim: true });

	if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
		throw new Error('Private or local network targets are not allowed');
	}

	return addresses as ResolvedAddress[];
}
