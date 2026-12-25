import type { Mood, Role } from '../types'

// Four cybernetic busts behind smoked glass. Every picture is one small SVG the app draws as an
// image: it moves by CSS alone (transform and opacity), with no timer and no hook behind it.
export const ROLES: readonly Role[] = ['planificateur', 'codeur', 'testeur', 'relecteur']
export const NAME: Record<Role, string> = {
  planificateur: 'AXIOM',
  codeur: 'VULKAN',
  testeur: 'AEGIS',
  relecteur: 'NULL-X',
}
export const COLOR: Record<Role, string> = {
  planificateur: '#22D3EE',
  codeur: '#F97316',
  testeur: '#A3E635',
  relecteur: '#F43F5E',
}
const UNIT: Record<Role, { code: string; badge: string; floor: string }> = {
  planificateur: { code: 'SYS-01', badge: 'PLAN', floor: '#071920' },
  codeur: { code: 'EXE-02', badge: 'EXEC', floor: '#1C0F07' },
  testeur: { code: 'CHK-03', badge: 'AUDIT', floor: '#0D1607' },
  relecteur: { code: 'KRN-04', badge: 'KERN', floor: '#1C070D' },
}
// Each unit breathes and blinks at its own pace, so the four never move as one: the half seconds one
// breath takes and the one it starts on, then the seconds between two blinks and when the first comes.
const TEMPO: Record<Role, { breath: number; from: number; blink: number; first: number }> = {
  planificateur: { breath: 12, from: 2, blink: 4.5, first: 1.5 },
  codeur: { breath: 14, from: 9, blink: 5.5, first: 3 },
  testeur: { breath: 10, from: 4, blink: 5, first: 0.5 },
  relecteur: { breath: 16, from: 13, blink: 4, first: 2.5 },
}

type Art = { defs: string; back: string; body: string; head: string; eyes: string; mouth: string }

// The lights are drawn twice: a blurred copy underneath is their bloom.
const lit = (shape: string, color: string) => `<g class="gl" fill="${color}" stroke="${color}" filter="url(#g)">${shape}</g>`

const VISOR_A = '<path d="M21.5 24.3H42.5L41.5 29.5 35 30.6 32 29.6 29 30.6 22.5 29.5Z"/>'
const VISOR_V = '<path d="M19.3 24.8H44.7L43 29.7 34.6 31 32 29.3 29.4 31 21 29.7Z"/>'
const EYES_N = '<path d="M34.3 27.3 40.7 26.1 40.2 28.4 34.7 28.9Z"/><path d="M23.6 26.1 29.9 27.3 29.5 28.9 24.2 28.4Z"/>'
const RUNES = '<path d="M35.4 20.6V24.2M35.4 20.6 37.9 22.4 35.4 24.2M39.5 31.4 37.1 33.6 39.5 35.8M33.5 31.3h2.3" fill="none" stroke-width=".75" stroke-linecap="round" stroke-linejoin="round"/>'

const ART: Record<Role, Art> = {
  // AXIOM: tactical hood, face in shadow, one wide cyan visor, a rebreather for a mouth.
  planificateur: {
    defs:
      '<linearGradient id="a1" x1=".15" y1="0" x2=".8" y2="1"><stop stop-color="#A5E0EF"/><stop offset=".3" stop-color="#3F8AA0"/><stop offset=".7" stop-color="#1B4756"/><stop offset="1" stop-color="#0D2932"/></linearGradient>' +
      '<radialGradient id="a2" cx=".5" cy=".4" r=".65"><stop stop-color="#0C2029"/><stop offset="1" stop-color="#010405"/></radialGradient>' +
      '<linearGradient id="a3" x2="0" y2="1"><stop stop-color="#6FAEC0"/><stop offset=".5" stop-color="#22505F"/><stop offset="1" stop-color="#0B2029"/></linearGradient>' +
      '<linearGradient id="a4" x2="0" y2="1"><stop stop-color="#CFFAFE"/><stop offset=".45" stop-color="#22D3EE"/><stop offset="1" stop-color="#0E7490"/></linearGradient>' +
      '<linearGradient id="a5" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#3A7C91"/><stop offset=".45" stop-color="#143843"/><stop offset="1" stop-color="#050F13"/></linearGradient>',
    back:
      '<circle cx="32" cy="27" r="23.5" fill="none" stroke="#22D3EE" stroke-opacity=".22" stroke-width=".6"/>' +
      '<circle cx="32" cy="27" r="29.5" fill="none" stroke="#22D3EE" stroke-opacity=".16" stroke-width=".6" stroke-dasharray="1.5 2.5"/>' +
      '<path d="M4 27H60M32 4V60" stroke="#22D3EE" stroke-opacity=".1" stroke-width=".5"/>',
    body:
      '<path d="M5 62C7 51 16.5 46.3 25 44.2L32 47.2 39 44.2C47.5 46.3 57 51 59 62Z" fill="url(#a5)"/>' +
      '<path d="M25 44.2 32 47.2 39 44.2 36.4 52H27.6Z" fill="#020608" fill-opacity=".85"/>' +
      '<path d="M21.6 46.4 26.4 40.4 32 43.8 37.6 40.4 42.4 46.4 38 51.2 32 47.8 26 51.2Z" fill="#12343F" stroke="#4A8799" stroke-width=".5"/>' +
      '<path d="M21.6 46.4 26.4 40.4M42.4 46.4 37.6 40.4" stroke="#22D3EE" stroke-width=".8" stroke-opacity=".95"/>' +
      '<path d="M11.5 53.5C14.5 50 19 48.3 22.6 47.4M52.5 53.5C49.5 50 45 48.3 41.4 47.4" stroke="#0A222B" stroke-width=".6" fill="none"/>' +
      '<path d="M7.5 55C10 50.6 15.5 47.8 21 46.3" stroke="#FFF" stroke-opacity=".3" stroke-width=".6" fill="none"/>',
    head:
      '<path d="M32 8.5C42.5 8.5 50 16.5 50 28 50 36 46.5 42 43.5 45.5L38.5 41.5H25.5L20.5 45.5C17.5 42 14 36 14 28 14 16.5 21.5 8.5 32 8.5Z" fill="url(#a1)" stroke="#03090C" stroke-width=".5"/>' +
      '<path d="M32 8.5V15M24 11.2C20 15 17.6 20.5 17.2 27M40 11.2C44 15 46.4 20.5 46.8 27" stroke="#06161C" stroke-width=".55" stroke-opacity=".55" fill="none"/>' +
      '<path d="M21.3 15C24.3 12.2 28 10.6 31.3 10.3 26.8 12.6 23.4 16.2 21.5 21.3Z" fill="#FFF" fill-opacity=".34"/>' +
      '<path d="M32 15C39.5 15 44 21 44 29 44 35 41 39 38.5 41.5H25.5C23 39 20 35 20 29 20 21 24.5 15 32 15Z" fill="url(#a2)"/>' +
      '<path d="M20.3 31C19.2 21.5 24.5 15 32 15 39.5 15 44.8 21.5 43.7 31" fill="none" stroke="#22D3EE" stroke-opacity=".6" stroke-width=".7"/>' +
      '<path d="M22.2 21.2H41.8L41 23.6H23Z" fill="#12343F" stroke="#4A8799" stroke-width=".4"/>' +
      '<path d="M23.5 31.2H40.5L39.6 37.8 35.6 41.3H28.4L24.4 37.8Z" fill="url(#a3)" stroke="#8CC6D6" stroke-width=".5" stroke-opacity=".7"/>' +
      '<path d="M32 31.2V35.4M26 33.3 29.6 35.4M38 33.3 34.4 35.4" stroke="#081A21" stroke-width=".55" stroke-opacity=".8"/>' +
      '<circle cx="25.9" cy="37.1" r="1.5" fill="#0B2029" stroke="#6FAEC0" stroke-width=".5"/><circle cx="38.1" cy="37.1" r="1.5" fill="#0B2029" stroke="#6FAEC0" stroke-width=".5"/>' +
      '<path d="M14.3 27C14.3 19.5 18.3 12.8 24.8 9.9" fill="none" stroke="#FFF" stroke-opacity=".4" stroke-width=".7"/>' +
      '<path d="M49.8 24.5C50.4 33 47.6 39.8 44.2 44.2" fill="none" stroke="#22D3EE" stroke-width="1"/>',
    eyes:
      lit(VISOR_A, '#22D3EE') +
      `<g fill="url(#a4)">${VISOR_A}</g><path d="M23 25.2H34" stroke="#FFF" stroke-width=".6" stroke-opacity=".85"/>` +
      '<ellipse cx="27" cy="27.5" rx="2.5" ry="1.1" fill="#FFF"/><ellipse cx="37" cy="27.5" rx="2.5" ry="1.1" fill="#FFF"/>',
    mouth:
      '<path d="M29.3 36.7h1.1v2.7h-1.1z"/><path d="M31.45 37.2h1.1v2.7h-1.1z"/><path d="M33.6 36.7h1.1v2.7h-1.1z"/>',
  },
  // VULKAN: armoured mecha helmet, crest and cheek guards, a plasma slit, vents for a mouth.
  codeur: {
    defs:
      '<linearGradient id="a1" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#B9B9C4"/><stop offset=".3" stop-color="#5E5E68"/><stop offset=".72" stop-color="#28282D"/><stop offset="1" stop-color="#101012"/></linearGradient>' +
      '<linearGradient id="a2" x2="1" y2="0"><stop stop-color="#9A3412"/><stop offset=".22" stop-color="#F97316"/><stop offset=".5" stop-color="#FDE68A"/><stop offset=".78" stop-color="#F97316"/><stop offset="1" stop-color="#9A3412"/></linearGradient>' +
      '<linearGradient id="a3" x1=".1" y1="0" x2=".7" y2="1"><stop stop-color="#8A8A95"/><stop offset=".5" stop-color="#3A3A41"/><stop offset="1" stop-color="#131316"/></linearGradient>' +
      '<linearGradient id="a4" x2="0" y2="1"><stop stop-color="#FDBA74"/><stop offset=".3" stop-color="#F97316"/><stop offset="1" stop-color="#7C2D12"/></linearGradient>',
    back:
      '<path d="M4 20H15L19 16M60 36H50L46 40M4 43H11M60 15H53" stroke="#F97316" stroke-opacity=".28" stroke-width=".6" fill="none"/>' +
      '<path d="M53 15h1.5v1.5H53zM10 42.3h1.5v1.5H10z" fill="#F97316" fill-opacity=".6"/>',
    body:
      '<path d="M20 44H44L46 62H18Z" fill="#0D0D0F"/>' +
      '<path d="M22.5 49H41.5M23 52.5H41" stroke="#34343A" stroke-width=".7"/>' +
      '<path d="M3 62 4.5 50 12 44.5 23.5 43.5 25 50 21 62Z" fill="url(#a3)" stroke="#9A9AA5" stroke-width=".5"/>' +
      '<path d="M61 62 59.5 50 52 44.5 40.5 43.5 39 50 43 62Z" fill="url(#a3)" stroke="#6B6B73" stroke-width=".5"/>' +
      '<path d="M6.5 50.5 12.5 46 15 47.5 8.5 52.5Z" fill="#F97316"/><path d="M57.5 50.5 51.5 46 49 47.5 55.5 52.5Z" fill="#C2410C"/>' +
      '<path d="M4.7 50 12 44.7 23.3 43.7" fill="none" stroke="#FFF" stroke-opacity=".45" stroke-width=".6"/>' +
      '<circle cx="19.5" cy="47.5" r="1" fill="#B9B9C4"/><circle cx="44.5" cy="47.5" r="1" fill="#71717A"/>',
    head:
      '<path d="M48.3 24 50 13.5H51.3L50.3 24Z" fill="#6B6B73"/>' +
      '<circle cx="15.3" cy="27" r="2.5" fill="#34343A" stroke="#9A9AA5" stroke-width=".5"/><circle cx="48.7" cy="27" r="2.5" fill="#232327" stroke="#71717A" stroke-width=".5"/>' +
      '<circle cx="15.3" cy="27" r=".9" fill="#F97316"/><circle cx="48.7" cy="27" r=".9" fill="#F97316"/>' +
      '<path d="M21 13H43L48 19 48.5 33 44 41 38 44H26L20 41 15.5 33 16 19Z" fill="url(#a1)" stroke="#0A0A0B" stroke-width=".5"/>' +
      '<path d="M16.2 19 21.1 13.2H42.9L47.8 19" fill="none" stroke="#F4F4F5" stroke-width=".6" stroke-opacity=".85"/>' +
      '<path d="M21.5 13.7H28L26.5 18.6 17.5 18.9Z" fill="#FFF" fill-opacity=".3"/>' +
      '<path d="M29 8H35L36 21.5H28Z" fill="url(#a4)" stroke="#431407" stroke-width=".5"/><path d="M30.3 9.2H33.7" stroke="#FFF7ED" stroke-width=".7"/>' +
      '<path d="M17.3 19.6H46.7L44.8 24.2H19.2Z" fill="#1C1C20" stroke="#6B6B73" stroke-width=".4"/>' +
      '<path d="M16 30.5 21 31.8 24.5 37.8 22.5 42.3 19.7 40.8Z" fill="#4A4A52" stroke="#8A8A95" stroke-width=".4"/>' +
      '<path d="M48 30.5 43 31.8 39.5 37.8 41.5 42.3 44.3 40.8Z" fill="#232327" stroke="#5B5B63" stroke-width=".4"/>' +
      '<circle cx="19.5" cy="34.2" r=".7" fill="#D4D4D8"/><circle cx="44.5" cy="34.2" r=".7" fill="#71717A"/>' +
      '<path d="M25.5 33.3H38.5L37 42H27Z" fill="#0B0B0D" stroke="#6B6B73" stroke-width=".5"/>' +
      '<path d="M48 19 48.5 33 44 41" fill="none" stroke="#F97316" stroke-width="1" stroke-opacity=".9"/>',
    eyes:
      lit(VISOR_V, '#F97316') +
      `<g fill="url(#a2)">${VISOR_V}</g><path d="M21 25.6H31" stroke="#FFF" stroke-width=".6" stroke-opacity=".85"/>` +
      '<path d="M24 26.4h5.6l-.7 2.3h-4.2z" fill="#FFFBEB"/><path d="M40 26.4h-5.6l.7 2.3h4.2z" fill="#FFFBEB"/>',
    mouth:
      '<path d="M27.6 35.2h8.8v1.2h-8.8z"/><path d="M28 37.4h8v1.2h-8z"/><path d="M28.4 39.6h7.2v1.2h-7.2z"/>',
  },
  // AEGIS: pale ceramic sentinel, one big optic behind dark glass, two antennas, a speaker row.
  testeur: {
    defs:
      '<linearGradient id="a1" x1=".15" y1="0" x2=".8" y2="1"><stop stop-color="#FFF"/><stop offset=".34" stop-color="#C6D0BB"/><stop offset=".72" stop-color="#76816B"/><stop offset="1" stop-color="#3A4334"/></linearGradient>' +
      '<radialGradient id="a2" cx=".5" cy=".45" r=".6"><stop stop-color="#15230F"/><stop offset="1" stop-color="#020402"/></radialGradient>' +
      '<radialGradient id="a3"><stop stop-color="#FFF"/><stop offset=".3" stop-color="#D9F99D"/><stop offset=".62" stop-color="#A3E635"/><stop offset="1" stop-color="#3F6212"/></radialGradient>' +
      '<linearGradient id="a4" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#8E9A82"/><stop offset=".45" stop-color="#3A4433"/><stop offset="1" stop-color="#0C100A"/></linearGradient>',
    back:
      '<circle cx="32" cy="27.5" r="24" fill="none" stroke="#A3E635" stroke-opacity=".2" stroke-width=".6" stroke-dasharray="6 3"/>' +
      '<path d="M32 4V8M5 27.5H8.5M59 27.5H55.5" stroke="#A3E635" stroke-opacity=".4" stroke-width=".6"/>',
    body:
      '<path d="M9 62C11 52 19.5 47.5 27 46H37C44.5 47.5 53 52 55 62Z" fill="url(#a4)"/>' +
      '<path d="M27.5 39H36.5V47H27.5Z" fill="#111610"/><path d="M27.5 41.5H36.5M27.5 44H36.5" stroke="#4A5542" stroke-width=".6"/>' +
      '<path d="M19.5 50.2C24 47.9 28 47 32 47 36 47 40 47.9 44.5 50.2" fill="none" stroke="#E8EEDF" stroke-width=".8" stroke-opacity=".75"/>' +
      '<path d="M12.5 56C15.5 51.5 20.5 49 25 48" fill="none" stroke="#FFF" stroke-opacity=".3" stroke-width=".6"/>' +
      '<circle cx="32" cy="49.7" r="1.1" fill="#A3E635"/>',
    head:
      '<path d="M24.5 16 22.9 7.4M45 17 49.5 8.5" stroke="#C6D0BB" stroke-width="1.1" stroke-linecap="round"/>' +
      '<circle cx="22.9" cy="7.4" r="1.4" fill="#A3E635"/><circle cx="49.5" cy="8.5" r="1.2" fill="#A3E635"/>' +
      '<path d="M13.2 23.5h2.8v8.5h-2.8z" fill="#59644F"/><path d="M48 23.5h2.8v8.5H48z" fill="#2B3326"/>' +
      '<path d="M13.9 26.3h1.4v3h-1.4z" fill="#A3E635"/><path d="M48.7 26.3h1.4v3h-1.4z" fill="#A3E635" fill-opacity=".8"/>' +
      '<path d="M32 10C42.5 10 49 17.5 49 27 49 35 44.5 41 38 42.5H26C19.5 41 15 35 15 27 15 17.5 21.5 10 32 10Z" fill="url(#a1)" stroke="#20261C" stroke-width=".5"/>' +
      '<path d="M17 20.5C22.5 16.8 41.5 16.8 47 20.5M32 10V17.7" fill="none" stroke="#4A5542" stroke-width=".5" stroke-opacity=".8"/>' +
      '<ellipse cx="24.5" cy="15.3" rx="4.8" ry="2" transform="rotate(-28 24.5 15.3)" fill="#FFF" fill-opacity=".85"/>' +
      '<path d="M19.5 22.5C24 20.3 40 20.3 44.5 22.5 46 28 44.5 34.5 40 38H24C19.5 34.5 18 28 19.5 22.5Z" fill="url(#a2)" stroke="#1A2416" stroke-width=".5"/>' +
      '<path d="M21 23.5C25 21.8 31 21.3 36 21.6L27 37.2H24.5C20.8 34 19.8 28.5 21 23.5Z" fill="#FFF" fill-opacity=".09"/>' +
      '<path d="M18.6 22.9C23.5 19.9 40.5 19.9 45.4 22.9L44.9 25C40 22.6 24 22.6 19.1 25Z" fill="#8E9A82" stroke="#20261C" stroke-width=".4"/>' +
      '<circle cx="32" cy="27.5" r="6.6" fill="#050A04" stroke="#59644F" stroke-width=".8"/>' +
      '<path d="M48.9 24C49.5 32 45 40 38.5 42.3" fill="none" stroke="#A3E635" stroke-width="1" stroke-opacity=".9"/>',
    eyes:
      lit('<circle cx="32" cy="27.5" r="4.3"/>', '#A3E635') +
      '<circle cx="32" cy="27.5" r="5.2" fill="none" stroke="#A3E635" stroke-width=".7" stroke-opacity=".9"/>' +
      '<circle cx="32" cy="27.5" r="3.7" fill="url(#a3)"/><circle cx="32" cy="27.5" r="1.4" fill="#0A1405"/><circle cx="30.7" cy="26.2" r=".85" fill="#FFF"/>' +
      '<circle cx="22.7" cy="25.6" r="1.05" fill="#A3E635" fill-opacity=".85"/><circle cx="41.3" cy="25.6" r="1.05" fill="#A3E635" fill-opacity=".85"/>',
    mouth:
      '<circle cx="27" cy="36.1" r=".75"/><circle cx="29.5" cy="36.1" r=".75"/><circle cx="32" cy="36.1" r=".75"/><circle cx="34.5" cy="36.1" r=".75"/><circle cx="37" cy="36.1" r=".75"/>',
  },
  // NULL-X: deep hood, a bone half-mask cut with red runes, one eye burning in the dark.
  relecteur: {
    defs:
      '<linearGradient id="a1" x1=".15" y1="0" x2=".8" y2="1"><stop stop-color="#9A4D64"/><stop offset=".28" stop-color="#4A1A2B"/><stop offset=".7" stop-color="#260C16"/><stop offset="1" stop-color="#14060B"/></linearGradient>' +
      '<linearGradient id="a2" x2="1" y2="0"><stop stop-color="#FAF5F6"/><stop offset=".5" stop-color="#BDB3B7"/><stop offset="1" stop-color="#5A5053"/></linearGradient>' +
      '<linearGradient id="a3" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#5E2638"/><stop offset=".45" stop-color="#220B14"/><stop offset="1" stop-color="#060203"/></linearGradient>' +
      '<linearGradient id="a4" x2="0" y2="1"><stop stop-color="#FFF1F2"/><stop offset="1" stop-color="#F43F5E"/></linearGradient>',
    back:
      '<path d="M10 4V60M17 4V60M47 4V60M54 4V60" stroke="#F43F5E" stroke-opacity=".2" stroke-width=".6" stroke-dasharray="1 3 4 2"/>' +
      '<path d="M51 14h2v2h-2zM8 22h2v2H8zM53 33h1.5v1.5H53z" fill="#F43F5E" fill-opacity=".55"/>',
    body:
      '<path d="M4 62C6 51 15.5 46.3 24 44.5L32 48 40 44.5C48.5 46.3 58 51 60 62Z" fill="url(#a3)"/>' +
      '<path d="M24 44.5 32 48 40 44.5 37 53H27Z" fill="#030101"/>' +
      '<path d="M13.5 54.5C15.5 50.8 19.5 48.6 23.3 47.6M50.5 54.5C48.5 50.8 44.5 48.6 40.7 47.6" stroke="#0A0306" stroke-width=".6" fill="none"/>' +
      '<path d="M6.5 55C9 50.5 14.5 47.7 20.5 46.2" fill="none" stroke="#FFB3C0" stroke-opacity=".35" stroke-width=".6"/>' +
      '<path d="M32 47.2 33.7 49.4 32 51.6 30.3 49.4Z" fill="#F43F5E"/>',
    head:
      '<path d="M30.5 8 36.5 4.3 38.2 9.5Z" fill="#4A1A2B" stroke="#040102" stroke-width=".5"/>' +
      '<path d="M33 7C44 7.5 51 17 50.5 29 50.2 37 46.5 42.5 43 45.5L38.5 41.5H25.5L21 45.5C17 42 13.2 36 13.5 28 13.8 17 21.5 7.3 33 7Z" fill="url(#a1)" stroke="#040102" stroke-width=".5"/>' +
      '<path d="M27 9.5C21.5 13.5 18 20 17 28M39.5 10C44 14 47 20.5 47.5 28M33 7C32.5 10 32.3 12.5 32.5 14.5" fill="none" stroke="#070204" stroke-width=".55" stroke-opacity=".6"/>' +
      '<path d="M22 13.8C25.2 10.8 29.3 9.1 33 8.9 28 11.4 24.3 15.2 22 20.5Z" fill="#FFF" fill-opacity=".22"/>' +
      '<path d="M32.5 14.5C40 14.5 44.5 21 44.3 29 44.2 35 41.5 39 38.5 41.5H25.5C22.5 39 19.8 35 19.7 29 19.5 21 25 14.5 32.5 14.5Z" fill="#040102"/>' +
      '<path d="M32 18.5C26.5 18.8 22.3 21.5 21.8 26 21.5 31.5 24 37.5 28.3 40.8L32 41.2Z" fill="#1E0B12"/>' +
      '<path d="M19.9 30.5C19 21.5 24.8 14.5 32.5 14.5 40 14.5 45.2 21.5 44.2 30.5" fill="none" stroke="#F43F5E" stroke-opacity=".5" stroke-width=".7"/>' +
      '<path d="M32 18.5 39.5 19.6C42.5 22 43.6 26 43.3 30 43 34.5 40.5 38.5 37 40.8L32 41.2Z" fill="url(#a2)" stroke="#16070D" stroke-width=".4"/>' +
      '<path d="M39.5 19.6C42.5 22 43.6 26 43.3 30 43 34.5 40.5 38.5 37 40.8 39.5 36 40.5 30 39.5 19.6Z" fill="#000" fill-opacity=".28"/>' +
      '<path d="M32 18.5V41.2" stroke="#FFF" stroke-opacity=".7" stroke-width=".5"/>' +
      '<path d="M33.5 27 41.3 25.5 40.7 29.1 34.1 29.7Z" fill="#16070D"/>' +
      `<g stroke="#F43F5E" filter="url(#g)">${RUNES}</g><g stroke="#E11D48">${RUNES}</g>` +
      '<path d="M13.6 27C14 19 18.5 12 25.5 8.8" fill="none" stroke="#FFB3C0" stroke-opacity=".5" stroke-width=".7"/>' +
      '<path d="M50.4 26C50.7 34 47.5 40.5 44 44.5" fill="none" stroke="#F43F5E" stroke-width="1"/>',
    eyes:
      lit(EYES_N, '#F43F5E') + `<g fill="url(#a4)">${EYES_N}</g>` +
      '<path d="M25 27 28.5 27.7M35.5 27.9 39.5 27.2" stroke="#FFF" stroke-opacity=".9" stroke-width=".5"/>',
    mouth:
      '<path d="M26.4 36.3h1v2.2h-1z"/><path d="M28.7 36.7h1v2.2h-1z"/><path d="M33.5 36.7h1v2.2h-1z"/><path d="M35.8 36.3h1v2.2h-1z"/>',
  },
}

const MONO = `font-family="'JetBrains Mono','SF Mono',Menlo,Consolas,monospace"`
const STILL = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'
// Cut corners, the big one at the bottom right: the same glass for the portraits and the terminal.
const PANEL = 'M8 4H56L60 8V49L51 60H8L4 56V8Z'
const RAIL = 47     // chest height, clear of the name plates: a relay runs along it, from picture to picture

// A hard square in the corner: the state, readable without the colour.
const MARK: Record<Mood, string> = {
  dort: '',
  travaille: '',
  attend: '<g class="w"><path d="M47 7.5h9.5v9.5H47z" fill="#FACC15" stroke="#000"/><path d="M51.75 9.5v4M51.75 14.8v1" stroke="#000" stroke-width="1.7"/></g>',
  content: '<path d="M47 7.5h9.5v9.5H47z" fill="#F4F4F5" stroke="#000"/><path d="M49 12.3l2.1 2.4 3.7-4.8" fill="none" stroke="#000" stroke-width="1.7"/>',
  inquiet: '<path d="M47 7.5h9.5v9.5H47z" fill="#EF4444" stroke="#000"/><path d="M49.4 9.9l4.7 4.7M54.1 9.9l-4.7 4.7" stroke="#FFF" stroke-width="1.7"/>',
}

export const SLOT = { width: 64, height: 64 }

/** A baton passed along the row: who sends, who receives, as places from 0 to 3. */
export type Relay = { from: number; to: number }
export type Pose = {
  mood: Mood
  /** Who speaks now, for the three others to look at. */
  speaker?: Role | null
  /** Where the unit looks: -1 to its left, 1 to its right, 0 straight ahead. */
  look?: number
  /** The unit holds the line: its visor and its equaliser pulse. */
  isTalking?: boolean
  /** The unit answers a click: it nods. */
  isNod?: boolean
  /** The picture shown under the pointer: a little larger, in a neon halo. */
  isZoom?: boolean
  /** No motion at all: one of many in a long list. */
  isStill?: boolean
  /** Work is in progress on the band: what lasts keeps on for half an hour, not five minutes. */
  isBusy?: boolean
  relay?: Relay | null
}

const SPEED = 0.005   // seconds for the pulse to cross one unit of a picture, 64 wide
const short = (value: number) => String(Math.round(value * 100) / 100)

// A picture drawn as an image is redrawn whole each time something in it moves, and the window is put
// together again each time: measured, that is what costs, far more than what moves. So what lasts moves
// in held steps, on one grid of half seconds for the four pictures: drawn together, they change in the
// same frame, twice a second and not sixty times. And it lasts for a time, not for ever: a band nobody
// feeds comes to rest and costs nothing, until the next line, pointer or click draws it again.
const TICK = 0.5
const LIFE = 300    // seconds the pictures keep moving once drawn
const BUSY = 1800   // the same while work is in progress: a unit at work is not seen to freeze
const SAID = 6      // seconds a unit moves its mouth for a line it does not work on

/** Classes worn one after the other, each held for its time: one <animate> inside what wears them. */
function steps(base: string, classes: string[], seconds: number, life: number, times: number[] = []): string {
  const values = classes.map(one => (one ? `${base} ${one}` : base)).join(';')
  const keys = times.length ? ` keyTimes="${times.map(time => Math.round((time / seconds) * 1e4) / 1e4).join(';')}"` : ''
  return `<animate attributeName="class" calcMode="discrete" values="${values}"${keys} dur="${short(seconds)}s" repeatCount="${Math.max(1, Math.round(life / seconds))}"/>`
}
/** What those classes do: nothing at all for someone who asked their system for less motion. */
const moving = (rules: string) => `@media (prefers-reduced-motion:no-preference){${rules}}`
/** One breath: heights along a sine, two pixels from the highest to the lowest. */
const breath = (count: number) =>
  Array.from({ length: count }, (_, i) => `.f${i}{transform:translateY(${short(-0.1 - Math.cos((2 * Math.PI * i) / count))}px)}`).join('')

// A voice: six beats, a quarter of a second each. Every bar and every part of a mouth plays the same
// six heights from its own beat, so they differ at any moment and still change together.
const BEAT = TICK / 2
const VOICE = ['scaleY(.3)', 'none', 'scaleY(.55)', 'scaleY(.25)', 'scaleY(.8)', 'scaleY(.45)']
const BEATS = VOICE.map((_, beat) => `v${beat}`)
const ENTRY = [0, 3, 1, 4, 2, 5]
const slot = (i: number) => `s${ENTRY[i % ENTRY.length] ?? 0}`
const voiced = VOICE.map((height, at) => `${BEATS.map((name, beat) => `.${name} .s${(at + 6 - beat) % 6}`).join()}{transform:${height}}`).join('')
// What glows follows the voice; under an alert it flickers.
const GLOW = [1, 0.5, 0.85, 0.4, 0.95, 0.6]
const ALARM = [1, 0.15, 0.9, 0.2, 1, 1]

const NONE = { link: '', pulse: '', css: '' }

/** The part of the relay rail one picture draws: the link that stays, the pulse, and when it crosses. */
function beam(at: number, relay: Relay, color: string): { link: string; pulse: string; css: string } {
  const { from, to } = relay
  const side = to > from ? 1 : -1
  const hops = Math.abs(to - from)
  const place = (at - from) * side
  if (hops === 0 || place < 0 || place > hops) return NONE
  const start = place === 0 ? 32 : side > 0 ? 0 : 64
  const end = place === hops ? 32 : side > 0 ? 64 : 0
  // One period for the four pictures: each keeps its own part of it, so the pulse never drifts.
  const period = hops * 64 * SPEED + 1
  const begins = place === 0 ? 0 : (place * 64 - 32) * SPEED
  const lands = begins + Math.abs(end - start) * SPEED
  const percent = (seconds: number) => `${short((seconds / period) * 100)}%`
  const move = (x: number) => `transform:translate(${x}px,${RAIL}px)`
  const wait = place === 0 ? '' : `0%{${move(start)};opacity:0;animation-timing-function:step-end}`
  let css = `.pu{opacity:0;animation:q ${short(period)}s linear 3 forwards}` +
    `@keyframes q{${wait}${percent(begins)}{${move(start)};opacity:1}${percent(lands)}{${move(end)};opacity:1}${percent(lands + 0.03)},100%{${move(end)};opacity:0}}`
  const tip = 1.7 * side
  const chevrons = [0.3, 0.62]
    .map(share => start + (end - start) * share)
    .map(x => `<path d="M${short(x - side)} ${short(RAIL - 1.7)}l${tip} 1.7 ${-tip} 1.7" fill="none" stroke="#FFF" stroke-width=".7" stroke-opacity=".8"/>`)
    .join('')
  const line = `d="M${Math.min(start, end)} ${RAIL}h${Math.abs(end - start)}" stroke="${color}"`
  let link = `<path ${line} stroke-width="2.6" stroke-opacity=".5" filter="url(#g)"/><path ${line} stroke-width=".9"/>${chevrons}`
  let pulse = `<g class="pu"><g transform="scale(${side} 1)"><path d="M-13 -1h13v2h-13z" fill="url(#tl)"/><circle r="3.4" fill="${color}" filter="url(#g)"/><circle r="1.6" fill="#FFF"/></g></g>`
  if (place === hops) {
    // The baton lands: one ring opens on the receiver.
    pulse += `<circle class="ri" cx="32" cy="${RAIL}" r="8" fill="none" stroke="#FFF" stroke-width="1.1"/>`
    css += `.ri{opacity:0;transform-box:fill-box;transform-origin:center;animation:r ${short(period)}s linear 3 forwards}` +
      `@keyframes r{0%{opacity:0;transform:scale(.15);animation-timing-function:step-end}${percent(lands)}{opacity:.95;transform:scale(.15)}${percent(lands + 0.45)},100%{opacity:0;transform:none}}`
  } else if (place === 0) {
    link += `<circle cx="32" cy="${RAIL}" r="1.7" fill="${color}" stroke="#FFF" stroke-width=".6"/>`
  }
  return { link, pulse, css }
}

/** One unit behind its glass. */
export function avatar(role: Role, pose: Pose): string {
  const { mood, speaker = null, look = 0, isTalking = false, isNod = false, isZoom = false, isStill = false, isBusy = false, relay = null } = pose
  const life = isBusy || mood === 'travaille' ? BUSY : LIFE
  const isOn = mood !== 'dort'
  const color = COLOR[role]
  const { code, floor } = UNIT[role]
  const art = ART[role]
  const tempo = TEMPO[role]
  const rail = relay ? beam(ROLES.indexOf(role), relay, COLOR[ROLES[relay.from] ?? role]) : NONE

  // What stands still: where the head and the eyes are turned, and the zoom under the pointer.
  const stance = '.avatar-eyes{transform-box:fill-box;transform-origin:center}.avatar-mouth>*,.e{transform-box:fill-box;transform-origin:bottom}' +
    (look === 0 ? '' : `.lk{transform:translateX(${2 * look}px)}.le{transform:translateX(${look}px)}`) +
    (isZoom ? '.zo{transform-origin:32px 32px;transform:scale(1.07)}' : '')
  // What moves once, as the picture comes: it glides, and it is over within seconds.
  const once = (look === 0 ? '' : '.lk,.le{animation:l .45s ease-out}@keyframes l{from{transform:none}}') +
    (isZoom ? '.zo{animation:z .16s ease-out}@keyframes z{from{transform:none}}' : '') +
    (isNod ? '.avatar-head{animation:n 1.1s ease-in-out}@keyframes n{0%,100%{transform:none}18%{transform:translateY(2.6px)}40%{transform:translateY(-.3px)}60%{transform:translateY(2.2px)}}' : '') +
    rail.css + STILL
  // What lasts: the breath, the blink, the voice and the mark that waits, each a class held for its time.
  const glow = mood === 'inquiet' ? ALARM : GLOW
  const lasting = moving(breath(tempo.breath) + '.shut{transform:scaleY(.08)}' +
    (isTalking ? voiced + glow.map((opacity, beat) => `.v${beat} .gl{opacity:${opacity}}`).join('') : '') +
    (mood === 'attend' ? '.dim{opacity:.25}' : ''))
  const motion = isStill ? '' : once + lasting
  const order = Array.from({ length: tempo.breath }, (_, i) => `f${(tempo.from + i) % tempo.breath}`)
  const floats = isStill ? '' : steps('av', order, tempo.breath * TICK, life)
  const blinks = isStill ? '' : steps('avatar-eyes', ['', 'shut', ''], tempo.blink, life, [0, tempo.first, tempo.first + 0.1])
  const speaks = isStill || !isTalking ? '' : steps('zo', BEATS, 6 * BEAT, mood === 'travaille' ? life : SAID)
  const mark = isStill || mood !== 'attend' ? MARK[mood] : MARK[mood].replace('>', `>${steps('w', ['', 'dim'], 2 * TICK, life)}`)

  // A voice is uneven: each bar of the equaliser and each part of the mouth comes in on its own beat.
  const bars = [3, 5, 2.2, 4.4, 3.4, 1.8]
    .map((height, i) => `<path class="e ${slot(i)}" d="M${short(36.5 + i * 2.3)} ${short(58.2 - height)}h1.5v${height}h-1.5z"/>`)
    .join('')
  let part = 0
  const mouth = art.mouth.replace(/<(path|circle) /g, (_, shape) => `<${shape} class="${slot(part++)}" `)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" data-unit="${role}" data-speaker="${speaker ?? ''}" data-look="${look}"><style>${stance}${motion}</style><defs>` +
    `<linearGradient id="bg" x2="0" y2="1"><stop stop-color="${floor}"/><stop offset="1" stop-color="#020203"/></linearGradient>` +
    `<radialGradient id="au" cx=".5" cy=".4" r=".5"><stop stop-color="${color}" stop-opacity="${isOn ? 0.55 : 0.3}"/><stop offset=".6" stop-color="${color}" stop-opacity="${isOn ? 0.16 : 0.08}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>` +
    '<radialGradient id="vg" cx=".5" cy=".45" r=".72"><stop offset=".6" stop-opacity="0"/><stop offset="1" stop-opacity=".55"/></radialGradient>' +
    '<linearGradient id="gs" x2=".75" y2="1"><stop stop-color="#FFF" stop-opacity=".26"/><stop offset=".5" stop-color="#FFF" stop-opacity=".04"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="mt" x2=".8" y2="1"><stop stop-color="#FAFAFA"/><stop offset=".3" stop-color="#8B8B94"/><stop offset=".55" stop-color="#27272A"/><stop offset=".8" stop-color="#52525B"/><stop offset="1" stop-color="#D4D4D8"/></linearGradient>' +
    `<linearGradient id="tl"><stop stop-color="${color}" stop-opacity="0"/><stop offset="1" stop-color="#FFF"/></linearGradient>` +
    '<pattern id="l" width="4" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h4v.5H0z" fill-opacity=".16"/></pattern>' +
    '<filter id="g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.3"/></filter>' +
    `<clipPath id="k"><path d="${PANEL}"/></clipPath>${art.defs}</defs><g class="zo">${speaks}` +
    `<path d="${PANEL}" transform="translate(1.5 2)" fill-opacity=".5"/>` +
    (isOn || isZoom ? `<path d="${PANEL}" fill="none" stroke="${color}" stroke-width="${isZoom ? 4 : 3}" stroke-opacity="${isZoom ? 1 : 0.5}" filter="url(#g)"/>` : '') +
    `<path d="${PANEL}" fill="url(#bg)"/><g clip-path="url(#k)"><path d="M0 0h64v64H0z" fill="url(#au)"/>${art.back}` +
    `<g class="av">${floats}${art.body}<g class="lk"><g class="avatar-head">${art.head}` +
    `<g class="le"><g class="avatar-eyes"${isOn ? '' : ' opacity=".6"'}>${blinks}${art.eyes}</g></g>` +
    `<g class="avatar-mouth" fill="${color}" fill-opacity="${isOn ? 0.9 : 0.45}">${mouth}</g></g></g></g>` +
    (isOn ? '' : '<path d="M0 0h64v64H0z" fill="#04060A" fill-opacity=".22"/>') +
    `<path d="M0 51.5h64V64H0z" fill-opacity=".66"/><path d="M4 51.5h56" stroke="${color}" stroke-opacity="${isOn ? 0.8 : 0.35}" stroke-width=".5"/>` +
    `<text x="7" y="58" ${MONO} font-size="7" font-weight="800" letter-spacing=".2" fill="${isOn ? color : '#C4C4CC'}">${NAME[role]}</text>` +
    `<g fill="${color}" fill-opacity="${isOn ? 1 : 0.4}">${bars}</g>` +
    '<path d="M0 0h64v64H0z" fill="url(#l)"/><path d="M0 0h64v64H0z" fill="url(#vg)"/><path d="M4 4H44L24 60H4Z" fill="url(#gs)"/>' +
    '<path d="M47 4 27 60" stroke="#FFF" stroke-opacity=".08" stroke-width="1.2"/></g>' +
    `<path d="${PANEL}" fill="none" stroke="#000" stroke-width="2.6"/><path d="${PANEL}" fill="none" stroke="url(#mt)" stroke-width="1.5"/>` +
    (isOn || isZoom ? `<path d="${PANEL}" fill="none" stroke="${isZoom ? '#FFF' : color}" stroke-width=".8"/>` : '') +
    `<path d="M4 8 8 4H19.5V11.5H4Z" fill-opacity=".78"/><text x="7.3" y="10.2" ${MONO} font-size="6.5" font-weight="900" fill="#FFF">${code.slice(-2)}</text>` +
    `${mark}</g>${rail.link}${isStill ? '' : rail.pulse}</svg>`
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const STATE: Record<Mood, string> = { dort: 'VEILLE', travaille: 'ACTIF', attend: 'ATTENTE', content: 'TERMINÉ', inquiet: 'ALERTE' }
const WIDE = 344   // never narrower than the row of portraits above it

/** The dialogue terminal: who speaks (and to whom, on a relay), the state, and the line. */
export function terminal(role: Role | null, mood: Mood, line: string, from: Role | null = null): { source: string; width: number; height: number } {
  const sender = role && from && from !== role ? from : null
  const color = role ? COLOR[sender ?? role] : '#A1A1AA'
  const title = role === null ? 'MAINFRAME' : sender ? `${NAME[sender]} ▸ ${NAME[role]}` : `${UNIT[role].code} // ${NAME[role]}`
  const badge = role === null ? 'NET' : sender ? 'RELAIS' : UNIT[role].badge
  // Monospaced: 0.6 em a character, and the letter spacing.
  const titleWidth = title.length * 7.5 + 7
  const badgeWidth = badge.length * 5.7 + 8
  const stateWidth = STATE[mood].length * 6
  const width = Math.ceil(Math.max((line.length + 2) * 7.8 + 40, titleWidth + badgeWidth + stateWidth + 90, WIDE))
  const box = `M8 3H${width - 8}L${width - 4} 7V37L${width - 14} 49H8L4 45V7Z`
  const right = width - 18
  const isBusy = mood === 'travaille'
  const bars = [0, 1, 2, 3, 4].map(i => `<path class="e ${slot(i)}" d="M${right - stateWidth - 20 + i * 3.5} 11h2v9h-2z"/>`).join('')
  const motion = isBusy ? moving(voiced) : ''
  // The line slides in and lights up when it changes; its first frame is already readable.
  const typed = '.t{animation:t .35s ease-out}@keyframes t{from{opacity:.35;transform:translateX(-4px)}}'
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 52" width="${width}" height="52"><style>.e{transform-box:fill-box;transform-origin:bottom;transform:scaleY(.33)}${motion}${typed}${STILL}</style>` +
    '<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#0D121C"/><stop offset="1" stop-color="#04060A"/></linearGradient>' +
    '<linearGradient id="s" x2="1" y2="1"><stop stop-color="#FFF" stop-opacity=".16"/><stop offset=".5" stop-color="#FFF" stop-opacity=".02"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="m" x2="1" y2="1"><stop stop-color="#FAFAFA"/><stop offset=".3" stop-color="#8B8B94"/><stop offset=".6" stop-color="#27272A"/><stop offset="1" stop-color="#A1A1AA"/></linearGradient>' +
    `<pattern id="l" width="4" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h4v.7H0z" fill-opacity=".24"/></pattern><clipPath id="k"><path d="${box}"/></clipPath></defs>` +
    `<path d="${box}" transform="translate(2 2.5)" fill-opacity=".45"/><path d="${box}" fill="url(#g)"/>` +
    `<g clip-path="url(#k)"><path d="M0 0h${width}v52H0z" fill="url(#l)"/><path d="M0 0h${Math.round(width * 0.6)}L${Math.round(width * 0.45)} 52H0Z" fill="url(#s)"/>` +
    `<path d="M0 0h7v52H0z" fill="${color}"/><path d="M0 26.5h${width}" stroke="${color}" stroke-opacity=".1" stroke-width=".6"/></g>` +
    `<path d="${box}" fill="none" stroke="#000" stroke-width="2.2"/><path d="${box}" fill="none" stroke="url(#m)" stroke-width="1.2" stroke-opacity=".9"/><g ${MONO} font-weight="800">` +
    `<text x="20" y="19.5" font-size="10.5" letter-spacing="1.2" fill="${color}">${escape(title)}</text>` +
    `<path d="M${22 + titleWidth} 11h${badgeWidth}v10.5h-${badgeWidth}z" fill="${color}"/><text x="${26 + titleWidth}" y="19.2" font-size="8" letter-spacing=".9" fill="#05070B">${badge}</text>` +
    `<g class="eq" fill="${color}">${isBusy ? steps('eq', BEATS, 6 * TICK, BUSY) : ''}${bars}</g><text x="${right}" y="19.5" text-anchor="end" font-size="8.5" letter-spacing=".9" fill="#A1A1AA">${STATE[mood]}</text>` +
    `<text class="t" x="17" y="38" font-size="12.5" font-weight="700" letter-spacing=".3" fill="#F4F4F5"><tspan fill="${color}">&gt; </tspan>${escape(line)}</text></g></svg>`
  return { source, width, height: 52 }
}

/** The key to the command post, drawn in the same glass as the units. */
export function chip(): { source: string; width: number; height: number } {
  const box = 'M6 2H68L72 6V20L66 28H6L2 24V6Z'
  // One telemetry bar per unit, in its colour: the row of four, in small.
  const levels = [6, 9, 5, 8]
  const units = ROLES.map((role, i) => `<path d="M${9 + i * 3} ${19 - (levels[i] ?? 6)}h2v${levels[i] ?? 6}h-2z" fill="${COLOR[role]}"/>`).join('')
  const source = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 74 30" width="74" height="30"><defs>' +
    '<linearGradient id="g" x2="0" y2="1"><stop stop-color="#141B29"/><stop offset="1" stop-color="#04060A"/></linearGradient>' +
    '<linearGradient id="s" x2="1" y2="1"><stop stop-color="#FFF" stop-opacity=".22"/><stop offset=".5" stop-color="#FFF" stop-opacity=".03"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="m" x2="1" y2="1"><stop stop-color="#FAFAFA"/><stop offset=".3" stop-color="#8B8B94"/><stop offset=".6" stop-color="#27272A"/><stop offset="1" stop-color="#A1A1AA"/></linearGradient></defs>' +
    `<path d="${box}" transform="translate(1.5 2)" fill-opacity=".45"/><path d="${box}" fill="url(#g)"/><path d="M2 2H46L34 28H2Z" fill="url(#s)"/>` +
    `<path d="${box}" fill="none" stroke="#000" stroke-width="2"/><path d="${box}" fill="none" stroke="url(#m)" stroke-width="1.1"/>` +
    `${units}<text x="23" y="18.8" ${MONO} font-size="9.5" font-weight="800" letter-spacing=".8" fill="#E4E4E7">AGENTS</text>` +
    '<path d="M64 11.5l3 3.5-3 3.5" fill="none" stroke="#A1A1AA" stroke-width="1.3"/></svg>'
  return { source, width: 74, height: 30 }
}
