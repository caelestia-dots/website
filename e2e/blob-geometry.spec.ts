import { expect, test } from '@playwright/test';
import {
    borderInset,
    resolveScene,
    RIGID,
    type Rect,
    type Scene,
} from '../components/ui/blob/geometry';
import { isResting, restingSpring, stepSpring } from '../components/ui/blob/spring';

const FRAME_TIME = 1 / 60;
const PICKER_SCALE = 0.000025;

const drawer = (x: number): Rect => ({ x, y: 76, width: 238, height: 130 });

const sceneWith = (rect: Rect, excludes: string[] = []): Scene => ({
    frame: { x: 8, y: 8, width: 1904, height: 1000 },
    frameRadius: 0,
    border: 8,
    guests: 0,
    shapes: [
        {
            name: 'tab',
            rect: { x: 1844, y: 8, width: 68, height: 68 },
            radii: [0, 0, 0, 30],
            join: 24,
            stretch: 0,
            deform: RIGID,
            excludes,
        },
        {
            name: 'drawer',
            rect,
            radii: [24, 0, 0, 30],
            join: 24,
            stretch: 0,
            deform: RIGID,
            excludes: [],
        },
    ],
});

const tabCorner = (scene: Scene) => resolveScene(scene).shapes[0].radii[3];

test('a corner squares off only where a neighbour meets it', () => {
    expect(tabCorner(sceneWith(drawer(1880)))).toBe(30);
    expect(tabCorner(sceneWith(drawer(1704)))).toBe(0);
});

test('excluded neighbours leave corners alone', () => {
    expect(tabCorner(sceneWith(drawer(1704), ['drawer']))).toBe(30);
    const reversed = sceneWith(drawer(1704));
    reversed.shapes[1].excludes = ['tab'];
    expect(tabCorner(reversed)).toBe(30);
});

test('stretches along its motion, then settles', () => {
    let spring = restingSpring();
    for (let i = 0; i < 6; i++) spring = stepSpring(spring, -1500, 0, FRAME_TIME, PICKER_SCALE);
    expect(spring.deform.xx).toBeGreaterThan(1);
    expect(spring.deform.yy).toBeLessThan(1);
    expect(isResting(spring)).toBe(false);
    for (let i = 0; i < 120; i++) spring = stepSpring(spring, 0, 0, FRAME_TIME, PICKER_SCALE);
    expect(spring.deform).toEqual(RIGID);
    expect(isResting(spring)).toBe(true);
});

test('ignores crawling and long frames', () => {
    const rest = restingSpring();
    expect(stepSpring(rest, 4, 0, FRAME_TIME, 1)).toEqual(rest);
    expect(stepSpring(rest, 1500, 0, 0.5, 1)).toEqual(rest);
});

test('the border gives way only to shapes just behind it', () => {
    const insetAt = (gap: number) => {
        const scene = sceneWith(drawer(1912 + gap));
        return borderInset(scene.shapes[1], scene);
    };
    expect(insetAt(-100)).toBe(0);
    expect(insetAt(5)).toBe(0);
    expect(insetAt(12)).toBeCloseTo(4.97, 1);
    expect(insetAt(16)).toBeGreaterThan(5);
    expect(insetAt(16)).toBeLessThanOrEqual(8);
    expect(insetAt(24)).toBe(0);
    expect(insetAt(40)).toBe(0);
    expect(borderInset(sceneWith(drawer(1928)).shapes[0], sceneWith(drawer(1928)))).toBe(0);
});

test('a border that has gone cannot give way', () => {
    const scene = { ...sceneWith(drawer(1928)), border: 0 };
    expect(borderInset(scene.shapes[1], scene)).toBe(0);
});
