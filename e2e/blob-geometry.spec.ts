import { expect, test } from '@playwright/test';
import { resolveScene, type Rect, type Scene } from '../components/ui/blob/geometry';

const BOX = { depth: 0, turn: 0 };

const drawer = (x: number): Rect => ({ x, y: 76, width: 238, height: 130 });

const sceneWith = (rect: Rect, excludes: string[] = []): Scene => ({
    frame: { x: 8, y: 8, width: 1904, height: 1000 },
    frameRadius: 0,
    shapes: [
        {
            name: 'tab',
            rect: { x: 1844, y: 8, width: 68, height: 68 },
            radii: [0, 0, 0, 30],
            join: 24,
            cookie: BOX,
            excludes,
        },
        {
            name: 'drawer',
            rect,
            radii: [24, 0, 0, 30],
            join: 24,
            cookie: BOX,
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

test('a corner squares off only where a cookie meets it', () => {
    const cornerBeside = (radius: number, turn: number) => {
        const [x, y] = [1844, 76];
        const scene = sceneWith({
            x: x - 200 - radius,
            y: y - radius,
            width: 2 * radius,
            height: 2 * radius,
        });
        scene.shapes[1].cookie = { depth: 0.06, turn };
        return tabCorner(scene);
    };
    const towardsCorner = Math.PI / 2;
    const halfAScallop = Math.PI / 9;
    expect(cornerBeside(200, towardsCorner)).toBeCloseTo(0);
    expect(cornerBeside(200, towardsCorner + halfAScallop)).toBe(30);
    expect(cornerBeside(150, towardsCorner)).toBe(30);
});
