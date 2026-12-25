import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sourcePath = resolve(__dirname, '../src/utils/alert-queue.ts');
const transpiled = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
	compilerOptions: {
		module: ts.ModuleKind.ESNext,
		target: ts.ScriptTarget.ES2022,
	},
}).outputText;
const { enqueueAlert, dequeueAlert } = await import(
	`data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`
);

test('enqueues distinct concurrent alerts in FIFO order without overwriting', () => {
	let queue = [];
	queue = enqueueAlert(queue, {
		title: 'Error',
		options: { message: 'Falló estadísticas.' },
	});
	queue = enqueueAlert(queue, {
		title: 'Error',
		options: { message: 'Falló lista de reportes.' },
	});

	assert.equal(queue.length, 2);
	assert.equal(queue[0].options.message, 'Falló estadísticas.');
	assert.equal(queue[1].options.message, 'Falló lista de reportes.');
});

test('deduplicates identical title and message alerts in queue', () => {
	let queue = [];
	queue = enqueueAlert(queue, {
		title: 'Error',
		options: { message: 'Ocurrió un error al cargar los datos.' },
	});
	queue = enqueueAlert(queue, {
		title: 'Error',
		options: { message: 'Ocurrió un error al cargar los datos.' },
	});

	assert.equal(queue.length, 1);
});

test('dequeues head alert and leaves remaining items intact', () => {
	let queue = [
		{ title: 'Error', options: { message: 'Primero' } },
		{ title: 'Error', options: { message: 'Segundo' } },
	];

	queue = dequeueAlert(queue);
	assert.equal(queue.length, 1);
	assert.equal(queue[0].options.message, 'Segundo');

	queue = dequeueAlert(queue);
	assert.equal(queue.length, 0);

	queue = dequeueAlert(queue);
	assert.equal(queue.length, 0);
});
