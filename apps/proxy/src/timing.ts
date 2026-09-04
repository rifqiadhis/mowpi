import { buildConnector } from 'undici';
import type net from 'node:net';
import type tls from 'node:tls';

type Socket = net.Socket | tls.TLSSocket;

type Connector = (
	options: Parameters<ReturnType<typeof buildConnector>>[0],
	callback: Parameters<ReturnType<typeof buildConnector>>[1]
) => Socket;

export interface ConnectionTimings {
	dnsMs: number;
	tcpMs: number;
}

export function createTimingConnector(address: string) {
	const connect = buildConnector({}) as Connector;
	const timings: ConnectionTimings = { dnsMs: 0, tcpMs: 0 };

	const connector: Connector = (options, callback) => {
		const start = performance.now();
		const socket = connect(
			{
				...options,
				hostname: address,
				servername: options.servername ?? options.hostname
			},
			(err, sock) => {
			if (err || !sock) {
				callback(err, null);
				return;
			}
			callback(null, sock);
			}
		);
		if (socket) {
			socket.once('lookup', () => {
				timings.dnsMs = performance.now() - start;
			});
			socket.once('connect', () => {
				timings.tcpMs = performance.now() - start;
			});
		}
		return socket;
	};

	return { connector, timings };
}
