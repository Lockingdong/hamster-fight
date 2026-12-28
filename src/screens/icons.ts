/** 介面上的像素小圖示，一個 # 是一格 */
const ART = {
  menu: `
...........
###########
###########
...........
###########
###########
...........
###########
###########`,
  help: `
...#####...
..##...##..
..##...##..
.......##..
......##...
.....##....
.....##....
...........
.....##....
.....##....`,
  music: `
...########
...########
...##....##
...##....##
...##....##
...##....##
.####..####
#####.#####
#####.#####
.###...###.`,
  sound: `
....##...#.
...###....#
..####.#..#
######..#.#
######..#.#
######..#.#
######..#.#
..####.#..#
...###....#
....##...#.`,
}
/** off 時圖案變淡，再蓋一條斜線，不靠顏色也看得出來 */
export function icon(name: keyof typeof ART, off = false): string {
  const cells = ART[name].trim().split('\n').flatMap((row, y) => [...row].flatMap((c, x) => c === '#' ? [`M${x} ${y}h1v1h-1z`] : [])).join('')
  const slash = (dx: number, w: number) => Array.from({ length: 11 }, (_, i) => `M${i + dx} ${10 - i}h${w}v1h-${w}z`).join('')
  return `<svg viewBox="-1 -1 13 13" shape-rendering="crispEdges" aria-hidden="true"><path d="${cells}" fill="#2b1710"${off ? ' opacity=".4"' : ''}/>${off ? `<path d="${slash(-2, 4)}" fill="#fff3d9"/><path d="${slash(-1, 2)}" fill="#e8452c"/>` : ''}</svg>`
}
