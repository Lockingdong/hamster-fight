import { CHARS, PROJ } from '../fighters'
import type { HitProps, MoveId, MoveKind } from '../fighters/types'
import { bodyHalf, hurtRect, moveOf, overlap, projRect, worldBox } from './collision'
import { clean, dirOf, doubleTap, held, LEFT, recordInput, RIGHT } from './commands'
import { rand } from './rng'
import {
  GRAVITY, INTRO_FRAMES, MAX_GAP, MAX_METER, MAX_ROUNDS, newFighter, ROUND_END_FRAMES, ROUND_FRAMES,
  STAGE_W, WALL, WINS_NEEDED,
  type EventType, type Fighter, type FState, type HitBy, type MatchState,
} from './state'

const SCALING = [1, 1, 0.8, 0.65, 0.5, 0.42, 0.36, 0.3, 0.28]
/** 追打浮空的對手時，傷害至少從這一段的遞減算起，免得提早挑空比打完整套還痛 */
const JUGGLE_SCALING = 4
const RANK: Record<MoveKind, number> = { light: 1, heavy: 2, throw: 9, special: 3, super: 4 }
const DOWN_STATES: FState[] = ['thrown', 'knockdown', 'getup', 'ko', 'win', 'lose']
const reeling = (f: Fighter) => f.state === 'hitstun' || f.state === 'launched'
const STUN_STATES: FState[] = ['hitstun', 'blockstun', 'launched', 'thrown']
const MAX_JUGGLE = 5
/** 一套連段最多接幾下輕攻擊 */
const MAX_LIGHTS = 3
/** 已經浮空的對手再被打，只會再浮一點點，夠接一招但不能一直挑空 */
const RELAUNCH = 4
/** 最後一下輕攻擊的硬直：夠接重攻擊，但不夠等收招後再接一下輕攻擊 */
const LAST_LIGHT_STUN = 12
const STEP_IN = 5
/** 持續奔跑的速度，相對於衝刺的爆發 */
const RUN = 0.85

/**
 * 唯一推進對戰的方式：固定每秒 60 次。直接修改並回傳 s。
 * 這裡不能使用時間、Math.random 或 DOM，否則日後線上同步會出錯。
 */
export function step(s: MatchState, in1: number, in2: number): MatchState {
  s.events = []
  s.frame++
  const live = s.phase === 'fight'
  const frozen = s.freeze > 0 || s.hitstop > 0
  recordInput(s.fighters[0], live ? clean(in1) : 0, frozen)
  recordInput(s.fighters[1], live ? clean(in2) : 0, frozen)
  if (s.freeze > 0) { s.freeze--; return s }
  if (s.hitstop > 0) { s.hitstop--; return s }

  if (s.phase === 'intro') {
    if (s.phaseT === INTRO_FRAMES) emit(s, 'roundStart', -1, 0, 0)
    if (--s.phaseT <= 0) { s.phase = 'fight'; emit(s, 'fight', -1, 0, 0) }
  }

  const prevX = [s.fighters[0].x, s.fighters[1].x]
  updateFighter(s, 0)
  updateFighter(s, 1)
  physics(s, 0)
  physics(s, 1)
  separate(s, prevX)
  updateProjectiles(s)
  if (s.phase === 'fight') {
    resolveHits(s)
    if (s.phase === 'fight') checkRound(s)
  } else if (s.phase === 'roundEnd') endPhase(s)
  return s
}

function emit(s: MatchState, type: EventType, who: number, x: number, y: number, power = 0, by?: HitBy) {
  s.events.push(by ? { type, who, x, y, power, by } : { type, who, x, y, power })
}

function set(f: Fighter, st: FState) {
  f.state = st
  f.frame = 0
  if (st !== 'attack') f.move = null
}
const keep = (f: Fighter, st: FState) => { if (f.state !== st) set(f, st) }
const gain = (f: Fighter, n: number) => { f.meter = Math.min(MAX_METER, f.meter + Math.round(n)) }

// ---- 角色動作 ----------------------------------------------------------

function updateFighter(s: MatchState, i: 0 | 1) {
  const f = s.fighters[i], o = s.fighters[1 - i], c = CHARS[f.char]
  f.frame++
  if (f.invuln > 0) f.invuln--
  if (f.noThrow > 0) f.noThrow--
  switch (f.state) {
    case 'idle': case 'walkF': case 'walkB': case 'crouch':
      ground(s, i); break
    case 'dash': {
      // 前 10 格是衝出去的爆發；之後按住前進就一直跑，放開才停
      const run = f.frame >= 10 && canRun(s, i)
      f.vx = c.dash * f.facing * (f.frame < 10 ? 1 : run ? RUN : 0.5)
      if (f.frame >= 4 && tryAct(s, i)) break
      if (f.frame >= 15 && !run) { set(f, 'idle'); ground(s, i) }
      else if (run && f.frame % 16 === 0) emit(s, 'dash', i, f.x, 0, 1)
      break
    }
    case 'backdash':
      f.vx = -c.dash * f.facing * (f.frame < 9 ? 0.9 : 0.3)
      if (f.frame >= 18) { set(f, 'idle'); ground(s, i) }
      break
    case 'prejump': {
      f.vx *= 0.5
      const d = dirOf(held(f), f.facing)
      if (!f.jumpDir) f.jumpDir = d.f ? 1 : d.b ? -1 : 0
      if (f.frame >= 4) {
        f.vy = c.jumpV
        f.vx = f.jumpDir * c.airV * f.facing
        set(f, 'air')
        emit(s, 'jump', i, f.x, 0)
      }
      break
    }
    case 'air': tryAct(s, i); break
    case 'land':
      f.vx = 0
      if (f.frame >= f.stun) { set(f, 'idle'); ground(s, i) }
      break
    case 'attack': updateAttack(s, i, o); break
    case 'hitstun': case 'blockstun':
      f.vx *= 0.85
      if (f.state === 'blockstun') f.crouching = dirOf(held(f), f.facing).d
      if (f.frame >= f.stun) { recover(f); ground(s, i) }
      break
    case 'thrown':
      f.x = o.x + o.facing * (40 - f.frame * 1.2)
      f.y = Math.min(80, f.frame * 5)
      if (f.frame >= 18) {
        const dir = o.facing
        f.y = 60
        f.combo = 0
        damage(s, i, f.thrownDmg, 1, false)
        launch(f, dir * 7, 5)
        s.hitstop = 8
        emit(s, 'hit', i, f.x, 60, 3, 'throw')
      }
      break
    case 'knockdown':
      f.vx *= 0.85
      if (f.frame >= 26) set(f, 'getup')
      break
    case 'getup':
      if (f.frame >= 14) { recover(f); f.invuln = 3; ground(s, i) }
      break
    case 'launched': break
    default: f.vx *= 0.85
  }
}

function recover(f: Fighter) {
  f.combo = 0
  f.juggle = 0
  f.crouching = false
  f.noThrow = 8
  set(f, 'idle')
}

/** 只按著前進、對手在前方而且還沒碰到，才能繼續跑；碰到就改回走路，不會把人一路推到牆邊 */
function canRun(s: MatchState, i: 0 | 1): boolean {
  const f = s.fighters[i], o = s.fighters[1 - i], d = dirOf(held(f), f.facing), gap = (o.x - f.x) * f.facing
  return s.phase === 'fight' && d.f && !d.u && !d.d && gap > (o.y > 60 ? 0 : bodyHalf(f) + bodyHalf(o) + 4)
}

/** 地面可自由行動時的處理 */
function ground(s: MatchState, i: 0 | 1) {
  const f = s.fighters[i], o = s.fighters[1 - i], c = CHARS[f.char]
  if (o.x !== f.x) f.facing = o.x > f.x ? 1 : -1
  if (s.phase !== 'fight') { f.vx = 0; keep(f, 'idle'); return }
  if (tryAct(s, i)) return
  const d = dirOf(held(f), f.facing)
  if (d.u) {
    f.jumpDir = d.f ? 1 : d.b ? -1 : 0
    set(f, 'prejump')
  } else if (d.d) { f.vx = 0; keep(f, 'crouch') }
  else if (doubleTap(f, false)) { set(f, 'dash'); f.vx = c.dash * f.facing; emit(s, 'dash', i, f.x, 0) }
  else if (doubleTap(f, true)) { set(f, 'backdash'); emit(s, 'dash', i, f.x, 0) }
  else if (d.f) { f.vx = c.walkF * f.facing; keep(f, 'walkF') }
  else if (d.b) { f.vx = -c.walkB * f.facing; keep(f, 'walkB') }
  else { f.vx = 0; keep(f, 'idle') }
}

/** 把預先輸入的指令換成目前狀況下真正能用的招式 */
function pickMove(s: MatchState, i: 0 | 1): MoveId | null {
  const f = s.fighters[i], o = s.fighters[1 - i], c = CHARS[f.char], air = f.y > 0
  const d = dirOf(held(f), f.facing)
  switch (f.cmd) {
    case 'super': return !air && f.meter >= MAX_METER ? 'super' : null
    case 'spA': case 'spB': {
      const id = air ? 'spB' : f.cmd
      const m = c.moves[id]
      if (air && !m.airOk) return null
      const sp = m.spawn?.[0]
      if (sp && s.projectiles.filter(p => p.owner === i && p.kind === sp.proj).length >= PROJ[sp.proj].limit) return null
      return id
    }
    case 'heavy':
      if (air) return 'airH'
      if (d.d || f.cmdLow) return 'crH'
      return d.f && canGrab(f, o, c.moves.throw.grab!.range) ? 'throw' : 'stH'
    case 'light': return air ? 'airL' : d.d || f.cmdLow ? 'crL' : 'stL'
    default: return null
  }
}

function tryAct(s: MatchState, i: 0 | 1): boolean {
  if (s.phase !== 'fight') return false
  const id = pickMove(s, i)
  if (!id) return false
  startMove(s, i, id)
  return true
}

function startMove(s: MatchState, i: 0 | 1, id: MoveId) {
  const f = s.fighters[i], o = s.fighters[1 - i], m = CHARS[f.char].moves[id]
  if (f.y <= 0) {
    if (o.x !== f.x) f.facing = o.x > f.x ? 1 : -1
    f.vx *= 0.4
  }
  if (m.kind === 'light') f.lights = reeling(o) ? f.lights + 1 : 1
  else if (!reeling(o)) f.lights = 0
  // 連段中往前踏一小步，補回上一招推開的距離
  if (f.y <= 0 && reeling(o) && (m.kind === 'light' || m.kind === 'heavy')) f.vx = STEP_IN * f.facing
  set(f, 'attack')
  f.move = id
  f.moveHit = 0
  f.hitMask = 0
  f.cmd = null
  if (m.kind === 'super') {
    f.meter = 0
    s.freeze = 48
    emit(s, 'super', i, f.x, f.y + 70)
  } else {
    if (m.kind === 'special') gain(f, 15)
    emit(s, 'swing', i, f.x, f.y + 60, RANK[m.kind])
  }
}

function updateAttack(s: MatchState, i: 0 | 1, o: Fighter) {
  const f = s.fighters[i], m = moveOf(f)!
  if (tryCancel(s, i)) return
  let moving = false
  for (const mo of m.motion ?? []) {
    if (f.frame < mo.from || f.frame > mo.to || (m.stopOnHit && f.moveHit)) continue
    if (mo.vx !== undefined) { f.vx = mo.vx * f.facing; moving = true }
    if (mo.vy !== undefined && f.frame === mo.from) f.vy = mo.vy
    if (mo.homing) {
      f.vx = Math.max(-14, Math.min(14, (o.x - f.x) / 44))
      moving = true
    }
  }
  if (!moving && f.y <= 0 && f.vy <= 0) f.vx *= 0.8
  for (const sp of m.spawn ?? []) {
    if (f.frame !== sp.at) continue
    const fwd = sp.fwd && dirOf(held(f), f.facing).f ? sp.fwd : 0
    const chain = sp.chain && reeling(o) ? sp.chain : null
    const x = sp.overOpponent ? o.x + (rand(s) * 2 - 1) * sp.overOpponent : f.x + sp.x * f.facing
    s.projectiles.push({
      id: s.nextId++, owner: i, kind: sp.proj, x: clampX(x, 20), y: f.y + sp.y,
      vx: (chain ? chain.vx : sp.vx + fwd) * f.facing, vy: chain ? chain.vy : sp.vy, age: 0,
    })
    emit(s, 'shoot', i, x, sp.y)
  }
  if (f.frame === m.quake) emit(s, 'fall', i, f.x + f.facing * 60, 0, 2)
  if (f.frame >= (f.moveHit === 1 ? m.hitTotal ?? m.total : m.total) && f.y <= 0) { set(f, 'idle'); ground(s, i) }
}

/** 打中（或被防）後可取消成更高階的招式；輕攻擊打中時還能再接輕攻擊；必殺技也可以蓋掉剛按出的輕／重攻擊。 */
function tryCancel(s: MatchState, i: 0 | 1): boolean {
  const f = s.fighters[i], m = moveOf(f)!
  if (!f.cmd || s.phase !== 'fight') return false
  const id = pickMove(s, i)
  if (!id || id === 'throw') return false
  const next = CHARS[f.char].moves[id].kind, cur = RANK[m.kind]
  const again = cur === 1 && next === 'light' && f.y <= 0 && f.moveHit === 1 && f.lights < MAX_LIGHTS
  if (cur >= RANK[next] && !again) return false
  if (f.y > 0 && next !== 'special') return false
  const lastHit = m.hits.length ? m.hits[m.hits.length - 1].to : 0
  const early = next === 'super' && cur <= 2 && f.frame <= 5
  const contact = cur === 3 ? f.moveHit === 1 : f.moveHit !== 0
  if (!early && !(contact && f.frame <= lastHit + 10)) return false
  startMove(s, i, id)
  return true
}

// ---- 移動與碰撞 --------------------------------------------------------

const clampX = (x: number, m = WALL) => Math.max(m, Math.min(STAGE_W - m, x))

function physics(s: MatchState, i: 0 | 1) {
  const f = s.fighters[i]
  if (f.state === 'thrown') { f.x = clampX(f.x); return }
  f.x = clampX(f.x + f.vx)
  if (f.y <= 0 && f.vy <= 0) { f.y = 0; f.vy = 0; if (f.state === 'launched') touchDown(s, i); return }
  f.y += f.vy
  f.vy -= GRAVITY
  if (f.y <= 0) { f.y = 0; f.vy = 0; touchDown(s, i) }
}

function touchDown(s: MatchState, i: 0 | 1) {
  const f = s.fighters[i]
  if (f.state === 'launched') {
    set(f, f.hp <= 0 ? 'ko' : 'knockdown')
    emit(s, 'fall', i, f.x, 0, 1)
    return
  }
  const m = moveOf(f)
  f.stun = m ? m.landRec ?? 4 : 3
  emit(s, m?.kind === 'super' ? 'fall' : 'land', i, f.x, 0, m?.kind === 'super' ? 3 : 0)
  f.vx = 0
  set(f, 'land')
}

/** 避免身體重疊，並限制兩人最遠距離讓鏡頭容得下。 */
function separate(s: MatchState, prevX: number[]) {
  const [a, b] = s.fighters
  const solid = (f: Fighter) => f.state !== 'thrown' && f.state !== 'ko' && f.state !== 'knockdown' && f.state !== 'launched'
  const need = bodyHalf(a) + bodyHalf(b)
  if (solid(a) && solid(b) && Math.abs(a.x - b.x) < need && Math.abs(a.y - b.y) < 85) {
    const dir = a.x === b.x ? -a.facing : a.x < b.x ? -1 : 1
    const push = (need - Math.abs(a.x - b.x)) / 2
    const ax = clampX(a.x + dir * push), bx = clampX(b.x - dir * push)
    a.x = ax
    b.x = bx
    const left = need - Math.abs(a.x - b.x)
    if (left > 0) {
      if (a.x <= WALL || a.x >= STAGE_W - WALL) b.x = clampX(b.x - dir * left)
      else a.x = clampX(a.x + dir * left)
    }
  }
  if (Math.abs(a.x - b.x) > MAX_GAP) {
    const gap = (x: number, y: number) => Math.abs(x - y)
    if (gap(a.x, prevX[1]) > gap(prevX[0], prevX[1])) a.x = prevX[0]
    if (gap(b.x, prevX[0]) > gap(prevX[1], prevX[0])) b.x = prevX[1]
  }
}

// ---- 命中判定 ----------------------------------------------------------

const hittable = (f: Fighter): boolean => {
  if (f.invuln > 0 || DOWN_STATES.includes(f.state)) return false
  const iv = moveOf(f)?.invuln
  return !(iv && f.frame >= iv[0] && f.frame <= iv[1])
}

function canGrab(f: Fighter, o: Fighter, range: number): boolean {
  return Math.abs(f.x - o.x) <= range && f.y <= 0 && o.y <= 0 && o.noThrow <= 0 &&
    !STUN_STATES.includes(o.state) && o.state !== 'prejump' && hittable(o)
}

function resolveHits(s: MatchState) {
  // 先收集再套用，雙方同一格打中時會互相命中，不會偏袒任何一邊
  const found: { att: 0 | 1; hit: HitProps; x: number; y: number }[] = []
  const grabs: { att: 0 | 1; dmg: number }[] = []
  for (const i of [0, 1] as const) {
    const f = s.fighters[i], o = s.fighters[1 - i], m = moveOf(f)
    if (!m) continue
    if (m.grab && f.frame === m.grab.at && canGrab(f, o, m.grab.range)) grabs.push({ att: i, dmg: m.grab.dmg })
    for (let k = 0; k < m.hits.length; k++) {
      const h = m.hits[k]
      if (f.frame < h.from || f.frame > h.to || f.hitMask & (1 << k)) continue
      if (!hittable(o) || (o.juggle >= MAX_JUGGLE && m.kind !== 'super')) continue
      const box = worldBox(f, h.box), hurt = hurtRect(o)
      if (!overlap(box, hurt)) continue
      f.hitMask |= 1 << k
      found.push({
        att: i, hit: h,
        x: (Math.max(box.l, hurt.l) + Math.min(box.r, hurt.r)) / 2,
        y: (Math.max(box.b, hurt.b) + Math.min(box.t, hurt.t)) / 2,
      })
      break
    }
  }

  if (grabs.length === 2) {
    for (const f of s.fighters) { set(f, 'blockstun'); f.stun = 16; f.vx = -f.facing * 9 }
    s.hitstop = 8
    emit(s, 'tech', -1, (s.fighters[0].x + s.fighters[1].x) / 2, 70)
  } else if (grabs.length === 1 && !found.some(h => h.att !== grabs[0].att)) {
    const { att, dmg } = grabs[0], f = s.fighters[att], o = s.fighters[1 - att]
    f.moveHit = 1
    f.invuln = 30
    o.thrownDmg = dmg
    o.vx = 0
    o.vy = 0
    set(o, 'thrown')
    emit(s, 'throw', att, o.x, 60)
  }

  for (const h of found) {
    const f = s.fighters[h.att], o = s.fighters[1 - h.att]
    const m = f.move ? CHARS[f.char].moves[f.move] : null
    const special = m ? RANK[m.kind] >= 3 : false
    const blocked = applyHit(s, h.att, h.hit, f.facing, o.x >= f.x ? RIGHT : LEFT, special, h.x, h.y, m?.kind === 'super' ? 'super' : 'body')
    if (f.state === 'attack') {
      if (f.moveHit !== 1) f.moveHit = blocked ? 2 : 1
      // 對手貼牆時改由攻擊方後退，避免在角落無限連打
      if (f.y <= 0 && f.vy <= 0 && (o.x <= WALL + 2 || o.x >= STAGE_W - WALL - 2)) f.vx = -f.facing * (blocked ? h.hit.kb : h.hit.hitKb ?? h.hit.kb)
    }
  }
  projectileHits(s)
}

function canBlock(f: Fighter, level: HitProps['level'], away: number): boolean {
  const ok = f.state === 'idle' || f.state === 'walkF' || f.state === 'walkB' || f.state === 'crouch' ||
    f.state === 'blockstun' || (f.state === 'land' && f.stun <= 3)
  const h = held(f)
  if (!ok || !(h & away)) return false
  const low = dirOf(h, f.facing).d
  return level === 'mid' || (level === 'low' ? low : !low)
}

/** 回傳是否被防禦 */
function applyHit(
  s: MatchState, att: 0 | 1, h: HitProps, dir: number, away: number, special: boolean, x: number, y: number, by: HitBy,
): boolean {
  const di = (1 - att) as 0 | 1, f = s.fighters[att], o = s.fighters[di]
  if (canBlock(o, h.level, away)) {
    o.crouching = dirOf(held(o), o.facing).d
    set(o, 'blockstun')
    o.stun = h.blockstun
    o.vx = dir * h.kb * 0.9
    if (special) o.hp = Math.max(1, o.hp - Math.round(h.dmg * 0.12))
    gain(f, h.dmg * 0.4)
    gain(o, h.dmg * 0.3)
    s.hitstop = Math.max(s.hitstop, h.stop - 2)
    emit(s, 'block', di, x, y, h.stop, by)
    return true
  }
  const crouched = o.state === 'crouch' || !!moveOf(o)?.low
  if (!reeling(o)) { o.combo = 0; o.juggle = 0 }
  const airborne = o.y > 0 || o.vy > 0 || o.state === 'launched'
  const m = moveOf(f)
  const juggled = o.state === 'launched'
  const kb = h.hitKb ?? h.kb
  o.combo++
  const dead = damage(s, di, h.dmg, SCALING[Math.min(Math.max(o.combo - 1, juggled && f.move !== 'super' ? JUGGLE_SCALING : 0), SCALING.length - 1)], true)
  if (f.move !== 'super') gain(f, h.dmg * 0.9)
  if (dead || h.launch || airborne) {
    o.juggle++
    launch(o, dir * (dead ? 7 : kb * 0.7), dead ? 10 : juggled && f.move !== 'super' ? RELAUNCH : h.launch ?? 6)
  } else {
    set(o, 'hitstun')
    o.crouching = crouched
    o.stun = Math.max(8, h.stun - (o.combo - 1))
    if (m?.kind === 'light' && f.lights >= MAX_LIGHTS) o.stun = Math.min(o.stun, LAST_LIGHT_STUN)
    o.vx = dir * kb
  }
  s.hitstop = Math.max(s.hitstop, h.stop)
  emit(s, 'hit', di, x, y, h.dmg >= 200 ? 3 : h.stop >= 10 ? 2 : 1, by)
  return false
}

function damage(s: MatchState, i: 0 | 1, dmg: number, scale: number, meter: boolean): boolean {
  const f = s.fighters[i], n = Math.max(1, Math.round(dmg * scale))
  // 回合已結束時的殘餘傷害不能再改變勝負
  f.hp = Math.max(s.phase === 'fight' ? 0 : 1, f.hp - n)
  if (meter) gain(f, n * 0.6)
  if (f.hp <= 0) emit(s, 'ko', i, f.x, f.y + 60)
  return f.hp <= 0
}

function launch(f: Fighter, vx: number, vy: number) {
  set(f, 'launched')
  f.vx = vx
  f.vy = vy
  f.crouching = false
}

// ---- 飛行道具 ----------------------------------------------------------

function updateProjectiles(s: MatchState) {
  s.projectiles = s.projectiles.filter(p => {
    const d = PROJ[p.kind]
    p.age++
    p.x += p.vx
    p.y += p.vy
    p.vy -= d.g
    if (d.g && p.y <= d.h / 2) { emit(s, 'poof', p.owner, p.x, 4); return false }
    return p.age < d.life && p.x > -40 && p.x < STAGE_W + 40
  })
}

function projectileHits(s: MatchState) {
  const gone = new Set<number>()
  for (const a of s.projectiles) for (const b of s.projectiles) {
    if (a.owner !== 0 || b.owner !== 1 || gone.has(a.id) || gone.has(b.id)) continue
    if (PROJ[a.kind].stays || PROJ[b.kind].stays || !overlap(projRect(a), projRect(b))) continue
    // 必殺技的飛行道具會壓過一般飛行道具
    if (!PROJ[a.kind].isSuper || PROJ[b.kind].isSuper) gone.add(a.id)
    if (!PROJ[b.kind].isSuper || PROJ[a.kind].isSuper) gone.add(b.id)
    emit(s, 'poof', -1, (a.x + b.x) / 2, (a.y + b.y) / 2)
  }
  for (const p of s.projectiles) {
    if (gone.has(p.id)) continue
    const d = PROJ[p.kind], o = s.fighters[1 - p.owner], me = s.fighters[p.owner]
    if (p.age < d.arm || !hittable(o) || (o.juggle >= MAX_JUGGLE && !d.isSuper)) continue
    const m = moveOf(o)
    if (m?.projInvuln && o.frame >= m.projInvuln[0] && o.frame <= m.projInvuln[1]) continue
    if (!overlap(projRect(p), hurtRect(o))) continue
    gone.add(p.id)
    const dir = p.vx > 0 ? 1 : p.vx < 0 ? -1 : o.x >= me.x ? 1 : -1
    applyHit(s, p.owner, d, dir, dir > 0 ? RIGHT : LEFT, true, p.x, p.y + (d.stays ? 15 : 0), d.isSuper ? 'super' : 'shot')
  }
  if (gone.size) s.projectiles = s.projectiles.filter(p => !gone.has(p.id))
}

// ---- 回合 --------------------------------------------------------------

function checkRound(s: MatchState) {
  const [a, b] = s.fighters
  const dead = [a.hp <= 0, b.hp <= 0]
  if (dead[0] || dead[1]) {
    finishRound(s, dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0)
    return
  }
  if (--s.clock > 0) return
  s.clock = 0
  const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp
  emit(s, 'timeup', -1, 0, 0)
  finishRound(s, ra === rb ? -1 : ra > rb ? 0 : 1)
}

function finishRound(s: MatchState, winner: number) {
  s.phase = 'roundEnd'
  s.phaseT = ROUND_END_FRAMES
  s.roundWinner = winner
  if (winner >= 0) s.wins[winner]++
}

function endPhase(s: MatchState) {
  s.phaseT--
  s.fighters.forEach((f, i) => {
    const calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'walkF' || f.state === 'walkB'
    if (calm && s.phaseT < ROUND_END_FRAMES - 60) set(f, s.roundWinner === i ? 'win' : 'lose')
  })
  if (s.phaseT > 0) return
  const [w0, w1] = s.wins
  if (w0 >= WINS_NEEDED || w1 >= WINS_NEEDED || s.round >= MAX_ROUNDS) {
    s.phase = 'matchEnd'
    s.matchWinner = w0 === w1 ? -1 : w0 > w1 ? 0 : 1
    return
  }
  const [a, b] = s.fighters
  s.fighters = [newFighter(a.char, 0, a.meter, a.maxHp), newFighter(b.char, 1, b.meter, b.maxHp)]
  s.projectiles = []
  s.round++
  s.roundWinner = null
  s.clock = ROUND_FRAMES
  s.phase = 'intro'
  s.phaseT = INTRO_FRAMES
}
