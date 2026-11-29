import type { BoundsMemo, SetBounds } from '../src/shared/hurdle/hurdle'

// a solvability memo that worker threads share through one SharedArrayBuffer,
// so a set solved by one worker is known to all of them. it has a fixed size
// and never resets: when it fills up it stops remembering new sets.
//
// open addressing with linear probing over slots of 4 int32s:
//   0-2  a 96-bit fingerprint of the candidate set. word 0 is never 0, and 0
//        marks an empty slot
//   3    the bounds: lower in bits 0-7, upper in bits 8-15 (0 for none)
// the int32 after the last slot counts the slots in use.
//
// a worker claims a slot by compare-exchanging word 0, then writes words 1-2.
// one that reads a slot before words 1-2 are written takes it for another set,
// so at worst a set gets two slots. bounds only ever tighten, so updates from
// different workers merge rather than overwrite.

const SLOT_WORDS = 4
// probes before giving up on a set, which bounds the cost of a full table
const MAX_PROBES = 32

export function allocateSharedBounds(slotBits: number): SharedArrayBuffer {
  return new SharedArrayBuffer(((1 << slotBits) * SLOT_WORDS + 1) * 4)
}

export function sharedBoundsSlots(buffer: SharedArrayBuffer): number {
  return (buffer.byteLength / 4 - 1) / SLOT_WORDS
}

export function sharedBoundsUsed(buffer: SharedArrayBuffer): number {
  const table = new Int32Array(buffer)
  return Atomics.load(table, table.length - 1)
}

// three murmur3-style hash lanes with different seeds and multipliers. module
// scope so fingerprinting doesn't allocate
let f1 = 0
let f2 = 0
let f3 = 0

function step(h: number, k: number, m: number): number {
  k = Math.imul(k, m)
  k = (k << 15) | (k >>> 17)
  k = Math.imul(k, 0x1b873593)
  h ^= k
  h = (h << 13) | (h >>> 19)
  return (Math.imul(h, 5) + 0xe6546b64) | 0
}

function finish(h: number, length: number): number {
  h ^= length
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  // 0 means empty or unwritten
  return h || 1
}

function fingerprint(candidates: number[]) {
  let h1 = 0x9747b28c
  let h2 = 0x2545f491
  let h3 = 0x61c88647
  for (let i = 0; i < candidates.length; i++) {
    const k = candidates[i]
    h1 = step(h1, k, 0xcc9e2d51)
    h2 = step(h2, k, 0x9e3779b1)
    h3 = step(h3, k, 0x85ebca77)
  }
  f1 = finish(h1, candidates.length)
  f2 = finish(h2, candidates.length)
  f3 = finish(h3, candidates.length)
}

export function sharedBoundsMemo(buffer: SharedArrayBuffer): BoundsMemo {
  const table = new Int32Array(buffer)
  const usedIndex = table.length - 1
  const mask = sharedBoundsSlots(buffer) - 1

  // the slot's first word index, or -1 if the set isn't there (and can't be
  // added when claim is set)
  function find(k1: number, k2: number, k3: number, claim: boolean): number {
    let slot = k1 & mask
    for (let probe = 0; probe < MAX_PROBES; probe++) {
      const base = slot * SLOT_WORDS
      let word = Atomics.load(table, base)
      if (word === 0) {
        if (!claim) return -1
        word = Atomics.compareExchange(table, base, 0, k1)
        if (word === 0) {
          Atomics.store(table, base + 1, k2)
          Atomics.store(table, base + 2, k3)
          Atomics.add(table, usedIndex, 1)
          return base
        }
        // another worker claimed it first: word is now its fingerprint
      }
      if (
        word === k1 &&
        Atomics.load(table, base + 1) === k2 &&
        Atomics.load(table, base + 2) === k3
      ) {
        return base
      }
      slot = (slot + 1) & mask
    }
    return -1
  }

  return function boundsFor(candidates: number[]): SetBounds {
    fingerprint(candidates)
    const k1 = f1
    const k2 = f2
    const k3 = f3
    let base = find(k1, k2, k3, false)

    const packed = () => (base < 0 ? 0 : Atomics.load(table, base + 3))

    function tighten(lower: number, upper: number) {
      if (base < 0) base = find(k1, k2, k3, true)
      if (base < 0) return
      for (;;) {
        const old = Atomics.load(table, base + 3)
        const oldUpper = (old >>> 8) & 0xff
        const newLower = Math.max(old & 0xff, lower)
        const newUpper =
          oldUpper === 0 || (upper !== 0 && upper < oldUpper) ? upper : oldUpper
        const next = newLower | (newUpper << 8)
        if (next === old) return
        if (Atomics.compareExchange(table, base + 3, old, next) === old) return
      }
    }

    return {
      unsolvableIn(numGuesses: number) {
        return numGuesses < (packed() & 0xff)
      },
      solvableIn(numGuesses: number) {
        const upper = (packed() >>> 8) & 0xff
        return upper !== 0 && numGuesses >= upper
      },
      setUnsolvableIn(numGuesses: number) {
        tighten(numGuesses + 1, 0)
      },
      setSolvableIn(numGuesses: number) {
        tighten(0, numGuesses)
      },
    }
  }
}
