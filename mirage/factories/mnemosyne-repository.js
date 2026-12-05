/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Factory, trait } from 'miragejs';

/**
 * A repository Mnemosyne knows: no credential and not indexed. The traits
 * give the states the default scenario seeds (mirage/route-handlers/mnemosyne.js).
 */
export default Factory.extend({
	workspaceId: '1',
	credentialSet: false,
	credentialUpdatedAt: null,
	indexedAt: null,
	indexedCommit: null,
	lastBuildAt: null,
	lastBuildStatus: null,

	withCredential: trait({
		credentialSet: true,
		credentialUpdatedAt: '2026-12-01T09:00:00.000Z'
	}),
	indexed: trait({
		indexedAt: '2026-12-02T03:00:00.000Z',
		indexedCommit: '4f2c9e1a7b3d5e6f8091a2b3c4d5e6f708192a3b',
		lastBuildAt: '2026-12-02T03:00:00.000Z',
		lastBuildStatus: 'succeeded'
	}),
	failedBuild: trait({
		lastBuildAt: '2026-12-03T03:00:00.000Z',
		lastBuildStatus: 'failed'
	})
});
