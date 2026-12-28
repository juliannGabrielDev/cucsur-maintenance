import assert from 'node:assert/strict';
import test from 'node:test';
import {
	getBoxAccessibilityProps,
	getButtonAccessibilityProps,
	getScalableLineHeight,
} from '../src/utils/a11y.ts';

test('getButtonAccessibilityProps exposes button role and disabled state by default', () => {
	assert.deepEqual(getButtonAccessibilityProps({}), {
		accessible: true,
		accessibilityRole: 'button',
		accessibilityState: { disabled: false },
	});
});

test('getButtonAccessibilityProps merges disabled and consumer accessibilityState', () => {
	assert.deepEqual(
		getButtonAccessibilityProps({
			disabled: true,
			accessibilityRole: 'link',
			accessibilityState: { busy: true },
		}),
		{
			accessible: true,
			accessibilityRole: 'link',
			accessibilityState: { busy: true, disabled: true },
		},
	);
});

test('getBoxAccessibilityProps only adds button role when pressable', () => {
	assert.deepEqual(getBoxAccessibilityProps({ isPressable: false }), {});
	assert.deepEqual(getBoxAccessibilityProps({ isPressable: true }), {
		accessible: true,
		accessibilityRole: 'button',
	});
	assert.deepEqual(
		getBoxAccessibilityProps({
			isPressable: true,
			accessibilityState: { selected: true },
		}),
		{
			accessible: true,
			accessibilityRole: 'button',
			accessibilityState: { selected: true },
		},
	);
});

test('getScalableLineHeight prevents line overlap at enlarged OS font scales', () => {
	assert.equal(getScalableLineHeight(14, 1), 24);
	assert.equal(getScalableLineHeight(14, 2), 48);
	assert.ok(getScalableLineHeight(14, 2) > 24);
	assert.equal(getScalableLineHeight(14, Number.NaN), 24);
	assert.equal(getScalableLineHeight(14, 0), 24);
});
