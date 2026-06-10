import { useState, useCallback, useRef } from "react";

// ============================================================
// DONNÉES POKER
// ============================================================
const ranks = ['A','K','Q','J','T','9','8','7','6','5','4','3','2'];

const buildAllHands = () => {
  const pairs = ranks.map(r => `${r}${r}`);
  const suited = [], offsuit = [];
  for (let i = 0; i < ranks.length; i++)
    for (let j = i + 1; j < ranks.length; j++) {
      suited.push(`${ranks[i]}${ranks[j]}s`);
      offsuit.push(`${ranks[i]}${ranks[j]}o`);
    }
  return [...pairs, ...suited, ...offsuit];
};
const ALL_HANDS = buildAllHands();

const ACTIONS = ['Raise','Call','Fold','3-bet Value','3-bet Bluff','4-bet Value','4-bet Bluff','Limp'];

const ACTION_COLORS = {
  'Raise':       { bg:'#dc2626', border:'#b91c1c' },
  'Call':        { bg:'#16a34a', border:'#15803d' },
  'Fold':        { bg:'#6b7280', border:'#4b5563' },
  '3-bet Value': { bg:'#dc2626', border:'#b91c1c' },
  '3-bet Bluff': { bg:'#2563eb', border:'#1d4ed8' },
  '4-bet Value': { bg:'#dc2626', border:'#b91c1c' },
  '4-bet Bluff': { bg:'#2563eb', border:'#1d4ed8' },
  'Limp':        { bg:'#16a34a', border:'#15803d' },
};

const buildRange = ({ raise=[], call=[], threeVal=[], threeBluff=[], fourVal=[], fourBluff=[], limp=[] }={}) => {
  const r = {};
  ALL_HANDS.forEach(h => r[h]='Fold');
  limp.forEach(h => r[h]='Limp');
  call.forEach(h => r[h]='Call');
  raise.forEach(h => r[h]='Raise');
  threeVal.forEach(h => r[h]='3-bet Value');
  threeBluff.forEach(h => r[h]='3-bet Bluff');
  fourVal.forEach(h => r[h]='4-bet Value');
  fourBluff.forEach(h => r[h]='4-bet Bluff');
  return r;
};

// ============================================================
// RANGES COMPLÈTES — extraites du PDF PokerCoaching
// ============================================================

// ---- RFI ----
// UTG: 10.1% — 134/134 raise
const utg_rfi = ['AA','KK','QQ','JJ','TT','99','88','77',
  'AKs','AQs','AJs','ATs','A9s','A8s','A7s','A6s','A5s','A4s','A3s','A2s',
  'KQs','KJs','KTs','K9s','K8s',
  'QJs','QTs','Q9s',
  'JTs','J9s',
  'T9s',
  'AKo','AQo'];

// UTG+1: 14.3% — 190/190 raise
const utg1_rfi = [...utg_rfi,
  '66','55',
  'K7s','K6s','K5s',
  'Q8s',
  'J8s',
  'T8s','98s','87s',
  'AJo','KQo'];

// UTG+2: 15.7% — 208/208 raise
const utg2_rfi = [...utg1_rfi,
  '44',
  'K4s','K3s','K2s',
  'Q7s','Q6s',
  'J7s',
  '76s','65s',
  'ATo','KJo'];

// Lojack: 18.3% — 242/242 raise
const lj_rfi = [...utg2_rfi,
  '33','22',
  'Q5s','Q4s','Q3s','Q2s',
  'J6s','J5s',
  'T7s',
  '97s','86s','75s','54s',
  'KTo','QJo'];

// Hijack: 21.3% — 282/282 raise
const hj_rfi = [...lj_rfi,
  'J4s','J3s','J2s',
  'T6s','T5s',
  '96s','85s','64s',
  'A9o','QTo','JTo'];

// Cutoff: 27.0% — 358/358 raise
const co_rfi = [...hj_rfi,
  'T4s','T3s','T2s',
  '95s','84s','74s','63s',
  'A8o','A7o','A6o','A5o','K9o'];

// Button: 51.1% — 678/678 raise (all suited + most offsuit combos)
const btn_extra_suited = ALL_HANDS.filter(h => h.endsWith('s') && !co_rfi.includes(h));
const btn_rfi = [...co_rfi, ...btn_extra_suited,
  'A4o','A3o','A2o',
  'K8o','K7o','K6o','K5o','K4o','K3o','K2o',
  'Q9o','Q8o',
  'J9o','T9o','98o','87o','76o'];

// Small Blind: Raise for value 8.9%, Raise as bluff 13.0%, Limp 48.6%
const sb_rfi_val = ['AA','KK','QQ','JJ','TT','99','88',
  'AKs','AQs','AJs','ATs',
  'KQs',
  'AKo','AQo'];
const sb_rfi_bluff = [
  'A9s','A8s','A7s','A6s','A5s','A4s','A3s','A2s',
  'K5s','K4s','K3s','K2s',
  'Q5s','Q4s','Q3s','Q2s',
  'J5s','J4s','J3s','J2s',
  'T5s','T4s','T3s','T2s',
  '95s','85s','75s','65s','54s','43s'];
const sb_limp_hands = ALL_HANDS.filter(h => !sb_rfi_val.includes(h) && !sb_rfi_bluff.includes(h));

// ---- FACING RFI EP/MP ----

// UTG+1 vs UTG: 3bet val 34.7%, bluff 20.4%, call 44.9%
const face_utg1_vs_utg = buildRange({
  threeVal: ['AA','KK','QQ','AKs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','AQs','AJs','ATs','KQs','KJs','QJs','JTs','T9s','99','88','77']
});

// UTG+2 vs UTG/UTG+1: same as UTG+1 vs UTG
const face_utg2_vs_utg = face_utg1_vs_utg;

// LJ vs UTG/UTG+1: same structure
const face_lj_vs_utg = face_utg1_vs_utg;

// LJ vs UTG+2: 3bet val 27.0%, bluff 25.4%, call 47.6%
const face_lj_vs_utg2 = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s']
});

// HJ vs UTG: same as LJ vs UTG
const face_hj_vs_utg = face_lj_vs_utg;
// HJ vs UTG+1: same
const face_hj_vs_utg1 = face_lj_vs_utg;
// HJ vs UTG+2: same as LJ vs UTG+2
const face_hj_vs_utg2 = face_lj_vs_utg2;

// HJ vs LJ: 3bet val 29.6%, bluff 30.6%, call 39.8%
const face_hj_vs_lj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s','KJs'],
  call: ['TT','99','88','77','66','55','AJs','ATs','A9s','KQs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// ---- FACING RFI CO ----

// CO vs UTG/UTG+1: 3bet val 26.0%, bluff 21.9%, call 52.1%
const face_co_vs_utg = buildRange({
  threeVal: ['AA','KK','QQ','AKs','AJo','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','66','55','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','76s']
});

// CO vs UTG+2: 3bet val 22.6%, bluff 28.6%, call 48.8%
const face_co_vs_utg2 = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s','KJs'],
  call: ['TT','99','88','77','66','55','AJs','ATs','KQs','KTs','QJs','QTs','JTs','T9s','98s','87s','76s']
});

// CO vs LJ: 3bet val 29.9%, bluff 28.9%, call 41.2%
const face_co_vs_lj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AJs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','ATs','A9s','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// CO vs HJ: 3bet val 26.1%, bluff 36.0%, call 37.8%
const face_co_vs_hj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AJs','ATs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s'],
  call: ['99','88','77','66','55','44','KQs','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','76s']
});

// ---- FACING RFI BUTTON ----

// BTN vs UTG: 3bet val 17.9%, bluff 25.3%, call 56.8%
const face_btn_vs_utg = buildRange({
  threeVal: ['AA','KK','QQ','AKs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','66','55','AQs','AJs','ATs','A9s','KQs','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','76s','AQo']
});

// BTN vs UTG+1: 3bet val 16.8%, bluff 25.7%, call 57.4%
const face_btn_vs_utg1 = face_btn_vs_utg;

// BTN vs UTG+2: 3bet val 21.0%, bluff 21.8%, call 57.1%
const face_btn_vs_utg2 = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','AQs','AJs','ATs','A9s','KQs','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','76s','AQo']
});

// BTN vs LJ: 3bet val 20.0%, bluff 24.0%, call 56.0%
const face_btn_vs_lj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','AJs','ATs','A9s','KQs','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','76s','65s']
});

// BTN vs HJ: 3bet val 19.7%, bluff 24.8%, call 55.5%
const face_btn_vs_hj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AJs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s','KQs'],
  call: ['TT','99','88','77','66','55','ATs','A9s','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','76s','65s']
});

// BTN vs CO: 3bet val 16.4%, bluff 27.9%, call 55.8%
const face_btn_vs_co = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AJs','ATs','KQs','AKo','AQo','AJo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s','K9s','K8s'],
  call: ['99','88','77','66','55','44','33','22','KJs','KTs','K9s','QJs','QTs','Q9s','JTs','J9s','T9s','T8s','98s','97s','87s','86s','76s','75s','65s','64s']
});

// ---- FACING RFI SMALL BLIND ----
// SB folds or 3bets — no calls (0%)

// SB vs UTG/UTG+1: 3bet val 18.3%, bluff 10.0%, call 71.7% (call = rare suited hands)
// Note: SB charts show CALL — these are specific hands vs UTG that are called
const face_sb_vs_utg = buildRange({
  threeVal: ['AA','KK','QQ','AKs','AKo'],
  threeBluff: ['A5s','A4s'],
  call: ['JJ','TT','99','88','77','AQs','AJs','ATs','KQs','KJs','QTs','JTs','T9s','AQo']
});

// SB vs UTG+2: 3bet val 15.9%, bluff 8.7%, call 75.4%
const face_sb_vs_utg2 = buildRange({
  threeVal: ['AA','KK','QQ','AKs','AKo'],
  threeBluff: ['A5s','A4s'],
  call: ['JJ','TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','QTs','JTs','T9s','98s','AQo']
});

// SB vs LJ: 3bet val 23.8%, bluff 17.5%, call 58.8%
const face_sb_vs_lj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s'],
  call: ['TT','99','88','77','66','55','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','AQo']
});

// SB vs HJ: 3bet val 20.9%, bluff 22.0%, call 57.1%
const face_sb_vs_hj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','AQo']
});

// SB vs CO: 3bet val 33.3%, bluff 66.7%, call 0%
const face_sb_vs_co = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','99','AKs','AQs','AJs','ATs','KQs','AKo','AQo','AJo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s','A7s','A6s',
    'K9s','K8s','K7s','K6s','K5s',
    'Q9s','Q8s','J9s','J8s','T8s','97s','86s','75s','65s','54s']
});

// SB vs BTN: 3bet val 36.2%, bluff 63.8%, call 0%
const face_sb_vs_btn = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','99','88',
    'AKs','AQs','AJs','ATs','A9s',
    'KQs','KJs',
    'AKo','AQo','AJo','KQo'],
  threeBluff: ['A8s','A7s','A6s','A5s','A4s','A3s','A2s',
    'K9s','K8s','K7s','K6s','K5s','K4s','K3s','K2s',
    'Q9s','Q8s','Q7s','Q6s','Q5s',
    'J9s','J8s','J7s',
    'T8s','T7s',
    '97s','96s','87s','86s','76s','75s','65s','64s','54s']
});

// ---- FACING RFI BIG BLIND ----

// BB vs UTG/UTG+1: 3bet val 7.0%, bluff 7.6%, call 85.4%
const face_bb_vs_utg = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  threeBluff: ['A5s','A4s','A3s'],
  call: ['TT','99','88','77','66','55','44','33','22',
    'AQs','AJs','ATs','A9s','A8s','A7s','A6s','A2s',
    'KQs','KJs','KTs','K9s','K8s',
    'QJs','QTs','Q9s','Q8s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s','64s','54s',
    'AQo','AJo','ATo',
    'KQo','KJo','KTo',
    'QJo','QTo','JTo']
});

// BB vs UTG+2: 3bet val 11.1%, bluff 10.1%, call 78.9%
const face_bb_vs_utg2 = buildRange({
  threeVal: ['AA','KK','QQ','JJ','AKs','AQs','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','44','33','22',
    'AJs','ATs','A9s','A8s','A7s','A6s',
    'KQs','KJs','KTs','K9s','K8s',
    'QJs','QTs','Q9s','Q8s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s','64s','54s',
    'AQo','AJo','ATo',
    'KQo','KJo','KTo',
    'QJo','QTo','JTo']
});

// BB vs LJ: 3bet val 13.2%, bluff 10.0%, call 76.7%
const face_bb_vs_lj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s'],
  call: ['99','88','77','66','55','44','33','22',
    'AJs','ATs','A9s','A8s','A7s','A6s',
    'KQs','KJs','KTs','K9s','K8s',
    'QJs','QTs','Q9s','Q8s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s','64s','54s',
    'AJo','ATo',
    'KQo','KJo','KTo',
    'QJo','QTo','JTo']
});

// BB vs HJ: 3bet val 15.7%, bluff 12.6%, call 71.7%
const face_bb_vs_hj = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AJs','AKo','AQo'],
  threeBluff: ['A5s','A4s','A3s','A2s','KJs'],
  call: ['99','88','77','66','55','44','33','22',
    'ATs','A9s','A8s','A7s','A6s',
    'KQs','KTs','K9s','K8s',
    'QJs','QTs','Q9s','Q8s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s','64s','54s',
    'AJo','ATo',
    'KQo','KJo','KTo',
    'QJo','QTo','JTo']
});

// BB vs CO: 3bet val 18.2%, bluff 14.4%, call 67.4%
const face_bb_vs_co = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AJs','KQs','AKo','AQo','AJo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s'],
  call: ['99','88','77','66','55','44','33','22',
    'ATs','A7s','A6s',
    'KJs','KTs','K9s','K8s',
    'QJs','QTs','Q9s','Q8s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s','64s','54s',
    'ATo',
    'KQo','KJo','KTo',
    'QJo','QTo','JTo']
});

// BB vs BTN: 3bet val 13.0%, bluff 18.0%, call 69.0%
const face_bb_vs_btn = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','99','AKs','AQs','AJs','ATs','KQs','AKo','AQo','AJo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s','A7s','K9s','K8s'],
  call: ['88','77','66','55','44','33','22',
    'A6s',
    'KJs','KTs','K7s','K6s',
    'QJs','QTs','Q9s','Q8s','Q7s',
    'JTs','J9s','J8s','J7s',
    'T9s','T8s','T7s',
    '98s','97s','96s','87s','86s','85s','76s','75s','65s','64s','54s','53s',
    'ATo','A9o',
    'KQo','KJo','KTo',
    'QJo','QTo',
    'JTo','J9o','T9o']
});

// BB vs SB: 3bet val 11.9%, bluff 18.1%, call 69.9%
const face_bb_vs_sb = buildRange({
  threeVal: ['AA','KK','QQ','JJ','TT','99','AKs','AQs','AJs','ATs','KQs','AKo','AQo','AJo'],
  threeBluff: ['A5s','A4s','A3s','A2s','A9s','A8s','A7s','A6s','K9s','K8s','K7s','K6s'],
  call: ['88','77','66','55','44','33','22',
    'KJs','KTs','K5s','K4s','K3s','K2s',
    'QJs','QTs','Q9s','Q8s','Q7s','Q6s','Q5s',
    'JTs','J9s','J8s','J7s','J6s','J5s',
    'T9s','T8s','T7s','T6s','T5s',
    '98s','97s','96s','95s','87s','86s','85s','84s','76s','75s','74s','65s','64s','63s','54s','53s','43s',
    'ATo','A9o',
    'KQo','KJo','KTo',
    'QJo','QTo',
    'JTo','J9o','T9o','98o','87o']
});

// ---- UTG RFI vs 3-bet ----

// UTG vs UTG+1 3bet: 4bet val 20.9%, bluff 11.9%, call 32.8%, fold 34.4%
const utg_vs_utg1_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s'],
  call: ['JJ','TT','AQs','AJs','ATs','KQs','KJs','QJs','JTs']
});

// UTG vs UTG+2 3bet: 4bet val 20.9%, bluff 14.9%, call 37.3%
const utg_vs_utg2_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s'],
  call: ['JJ','TT','AQs','AJs','ATs','KQs','KJs','QJs','JTs','T9s','99']
});

// UTG vs LJ 3bet: same as vs UTG+2
const utg_vs_lj_3b = utg_vs_utg2_3b;

// UTG vs HJ 3bet: 4bet val 25.4%, bluff 17.9%, call 43.3%
const utg_vs_hj_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s'],
  call: ['TT','99','AQs','AJs','ATs','KQs','KJs','QJs','JTs','T9s','98s']
});

// UTG vs CO/BTN 3bet: 4bet val 25.4%, bluff 14.9%, call 55.2%
const utg_vs_co_btn_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s'],
  call: ['TT','99','88','77','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s','98s','87s']
});

// UTG vs SB/BB 3bet: 4bet val 25.4%, bluff 14.9%, call 59.7%, fold 0%
const utg_vs_sb_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','76s']
});

// ---- UTG+1 RFI vs 3-bet ----

// UTG+1 vs UTG+2 3bet: 4bet val 13.9%, bluff 17.8%, call 31.7%, fold 36.6%
const utg1_vs_utg2_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s'],
  call: ['JJ','TT','AQs','AJs','ATs','KQs','KJs','QJs','JTs','99']
});

// UTG+1 vs LJ 3bet: 4bet val 13.9%, bluff 15.8%, call 39.6%
const utg1_vs_lj_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s'],
  call: ['JJ','TT','99','AQs','AJs','ATs','KQs','KJs','QJs','JTs','T9s']
});

// UTG+1 vs HJ/CO 3bet: 4bet val 13.9%, bluff 21.8%, call 46.5%
const utg1_vs_hj_co_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s','98s']
});

// UTG+1 vs BTN 3bet: 4bet val 13.9%, bluff 23.8%, call 52.5%
const utg1_vs_btn_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// UTG+1 vs SB/BB 3bet: 4bet val 16.8%, bluff 23.8%, call 53.5%
const utg1_vs_sb_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// ---- UTG+2 RFI vs 3-bet ----

// UTG+2 vs LJ 3bet: 4bet val 13.5%, bluff 21.2%, call 40.4%
const utg2_vs_lj_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s']
});

// UTG+2 vs HJ 3bet: 4bet val 13.5%, bluff 23.1%, call 43.3%
const utg2_vs_hj_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s','98s']
});

// UTG+2 vs CO/BTN 3bet: 4bet val 13.5%, bluff 23.1%, call 51.9%
const utg2_vs_co_btn_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// UTG+2 vs SB/BB 3bet: 4bet val 16.3%, bluff 23.1%, call 49.0%
const utg2_vs_sb_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// ---- LJ RFI vs 3-bet ----

// LJ vs HJ 3bet: 4bet val 14.0%, bluff 19.8%, call 35.5%
const lj_vs_hj_3b = buildRange({
  fourVal: ['AA','KK','QQ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['JJ','TT','99','88','77','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s']
});

// LJ vs CO 3bet: 4bet val 16.5%, bluff 21.5%, call 35.5%
const lj_vs_co_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s']
});

// LJ vs BTN 3bet: 4bet val 16.5%, bluff 23.1%, call 39.7%
const lj_vs_btn_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s']
});

// LJ vs SB 3bet: 4bet val 16.5%, bluff 23.1%, call 52.9%
const lj_vs_sb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','AQo']
});

// LJ vs BB 3bet: 4bet val 16.5%, bluff 23.1%, call 43.8%
const lj_vs_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// ---- HJ RFI vs 3-bet ----

// HJ vs CO 3bet: 4bet val 14.2%, bluff 21.3%, call 46.8%
const hj_vs_co_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s']
});

// HJ vs BTN 3bet: 4bet val 14.2%, bluff 24.1%, call 49.9%
const hj_vs_btn_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['TT','99','88','77','66','55','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s']
});

// HJ vs SB 3bet: 4bet val 14.2%, bluff 19.9%, call 50.4%
const hj_vs_sb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s'],
  call: ['TT','99','88','77','66','55','AQs','AJs','ATs','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','AQo']
});

// HJ vs BB 3bet: 4bet val 14.2%, bluff 19.9%, call 37.6%
const hj_vs_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','AKs','AKo'],
  fourBluff: ['A5s','A4s','A3s'],
  call: ['TT','99','88','77','66','AQs','AJs','ATs','KQs','KJs','KTs','QJs','JTs','T9s','98s']
});

// ---- CO RFI vs 3-bet ----

// CO vs BTN/SB 3bet: 4bet val 12.8%, bluff 17.9%, call 42.5%
const co_vs_btn_sb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['99','88','77','66','55','AJs','ATs','A9s','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','AQo','AJo']
});

// CO vs BB 3bet: 4bet val 12.8%, bluff 15.6%, call 40.2%
const co_vs_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','TT','AKs','AQs','AKo'],
  fourBluff: ['A5s','A4s','A3s','A2s'],
  call: ['99','88','77','66','55','AJs','ATs','A9s','KQs','KJs','KTs','QJs','QTs','JTs','T9s','98s','87s','AQo']
});

// ---- BTN RFI vs 3-bet ----

// BTN vs SB/BB 3bet: 4bet val 10.6%, bluff 18.3%, call 36.3%
const btn_vs_sb_bb_3b = buildRange({
  fourVal: ['AA','KK','QQ','JJ','TT','99','AKs','AQs','AJs','AKo','AQo'],
  fourBluff: ['A5s','A4s','A3s','A2s','A8s','A7s','A6s','K9s','K8s'],
  call: ['88','77','66','55','44','33','22',
    'ATs','A9s',
    'KQs','KJs','KTs','K7s','K6s',
    'QJs','QTs','Q9s',
    'JTs','J9s','J8s',
    'T9s','T8s',
    '98s','97s','87s','86s','76s','75s','65s',
    'AJo','KQo','KJo']
});

// ---- SB RFI vs 3-bet (BB raises) ----

// SB RFI vs BB 3bet: 4bet val 12.4%, bluff 17.9%, call 33.8%
// Note: AA, KK, AKo NOT included (they were limped, used as limp/3-bet)
const sb_rfi_vs_bb_3b = buildRange({
  fourVal: ['QQ','JJ','TT','99','AKs','AQs','AJs','ATs'],
  fourBluff: ['A5s','A4s','A3s','A2s','A9s','A8s'],
  call: ['88','77','66','55','KQs','KJs','KTs','K9s','QJs','QTs','JTs','T9s','98s','87s','AQo']
});

// SB Limp vs BB Raise: 3bet val 3.7%, bluff 9.3%, call 77.6%
const sb_limp_vs_bb_raise = buildRange({
  threeVal: ['AA','KK','AKo'],
  threeBluff: ['A5s','A4s','A3s','A2s','KJs'],
  call: ['QQ','JJ','TT','99','88','77','66','55','44','33','22',
    'AQs','AJs','ATs','A9s','A8s','A7s','A6s',
    'KQs','KTs','K9s','K8s','K7s','K6s','K5s',
    'QJs','QTs','Q9s','Q8s','Q7s','Q6s','Q5s',
    'JTs','J9s','J8s','J7s',
    'T9s','T8s','T7s',
    '98s','97s','96s','87s','86s','85s','76s','75s','65s','64s','54s','53s','43s',
    'AQo','AJo','ATo','A9o','KQo']
});

// ============================================================
// REGISTRE COMPLET DES SITUATIONS
// ============================================================
const RANGES = {
  // RFI
  "RFI – UTG":          buildRange({ raise: utg_rfi }),
  "RFI – UTG+1":        buildRange({ raise: utg1_rfi }),
  "RFI – UTG+2":        buildRange({ raise: utg2_rfi }),
  "RFI – Lojack":       buildRange({ raise: lj_rfi }),
  "RFI – Hijack":       buildRange({ raise: hj_rfi }),
  "RFI – Cutoff":       buildRange({ raise: co_rfi }),
  "RFI – Button":       buildRange({ raise: btn_rfi }),
  "RFI – Small Blind":  buildRange({ raise:[...sb_rfi_val,...sb_rfi_bluff], limp:sb_limp_hands }),

  // Facing RFI – EP/MP
  "UTG+1 vs UTG open":       face_utg1_vs_utg,
  "UTG+2 vs UTG/UTG+1 open": face_utg2_vs_utg,
  "LJ vs UTG/UTG+1 open":    face_lj_vs_utg,
  "LJ vs UTG+2 open":        face_lj_vs_utg2,
  "HJ vs UTG open":          face_hj_vs_utg,
  "HJ vs UTG+1 open":        face_hj_vs_utg1,
  "HJ vs UTG+2 open":        face_hj_vs_utg2,
  "HJ vs LJ open":           face_hj_vs_lj,

  // Facing RFI – CO
  "CO vs UTG/UTG+1 open": face_co_vs_utg,
  "CO vs UTG+2 open":     face_co_vs_utg2,
  "CO vs LJ open":        face_co_vs_lj,
  "CO vs HJ open":        face_co_vs_hj,

  // Facing RFI – Button
  "BTN vs UTG open":  face_btn_vs_utg,
  "BTN vs UTG+1 open":face_btn_vs_utg1,
  "BTN vs UTG+2 open":face_btn_vs_utg2,
  "BTN vs LJ open":   face_btn_vs_lj,
  "BTN vs HJ open":   face_btn_vs_hj,
  "BTN vs CO open":   face_btn_vs_co,

  // Facing RFI – Small Blind
  "SB vs UTG/UTG+1 open": face_sb_vs_utg,
  "SB vs UTG+2 open":     face_sb_vs_utg2,
  "SB vs LJ open":        face_sb_vs_lj,
  "SB vs HJ open":        face_sb_vs_hj,
  "SB vs CO open":        face_sb_vs_co,
  "SB vs BTN open":       face_sb_vs_btn,

  // Facing RFI – Big Blind
  "BB vs UTG/UTG+1 open": face_bb_vs_utg,
  "BB vs UTG+2 open":     face_bb_vs_utg2,
  "BB vs LJ open":        face_bb_vs_lj,
  "BB vs HJ open":        face_bb_vs_hj,
  "BB vs CO open":        face_bb_vs_co,
  "BB vs BTN open":       face_bb_vs_btn,
  "BB vs SB open":        face_bb_vs_sb,

  // UTG RFI vs 3-bet
  "UTG vs UTG+1 3-bet":  utg_vs_utg1_3b,
  "UTG vs UTG+2 3-bet":  utg_vs_utg2_3b,
  "UTG vs LJ 3-bet":     utg_vs_lj_3b,
  "UTG vs HJ 3-bet":     utg_vs_hj_3b,
  "UTG vs CO/BTN 3-bet": utg_vs_co_btn_3b,
  "UTG vs SB/BB 3-bet":  utg_vs_sb_bb_3b,

  // UTG+1 RFI vs 3-bet
  "UTG+1 vs UTG+2 3-bet":  utg1_vs_utg2_3b,
  "UTG+1 vs LJ 3-bet":     utg1_vs_lj_3b,
  "UTG+1 vs HJ/CO 3-bet":  utg1_vs_hj_co_3b,
  "UTG+1 vs BTN 3-bet":    utg1_vs_btn_3b,
  "UTG+1 vs SB/BB 3-bet":  utg1_vs_sb_bb_3b,

  // UTG+2 RFI vs 3-bet
  "UTG+2 vs LJ 3-bet":     utg2_vs_lj_3b,
  "UTG+2 vs HJ 3-bet":     utg2_vs_hj_3b,
  "UTG+2 vs CO/BTN 3-bet": utg2_vs_co_btn_3b,
  "UTG+2 vs SB/BB 3-bet":  utg2_vs_sb_bb_3b,

  // LJ RFI vs 3-bet
  "LJ vs HJ 3-bet": lj_vs_hj_3b,
  "LJ vs CO 3-bet": lj_vs_co_3b,
  "LJ vs BTN 3-bet":lj_vs_btn_3b,
  "LJ vs SB 3-bet": lj_vs_sb_3b,
  "LJ vs BB 3-bet": lj_vs_bb_3b,

  // HJ RFI vs 3-bet
  "HJ vs CO 3-bet":  hj_vs_co_3b,
  "HJ vs BTN 3-bet": hj_vs_btn_3b,
  "HJ vs SB 3-bet":  hj_vs_sb_3b,
  "HJ vs BB 3-bet":  hj_vs_bb_3b,

  // CO RFI vs 3-bet
  "CO vs BTN/SB 3-bet": co_vs_btn_sb_3b,
  "CO vs BB 3-bet":     co_vs_bb_3b,

  // BTN/SB RFI vs 3-bet
  "BTN vs SB/BB 3-bet":     btn_vs_sb_bb_3b,
  "SB RFI vs BB 3-bet":     sb_rfi_vs_bb_3b,
  "SB Limp vs BB raise":    sb_limp_vs_bb_raise,
};

const RANGE_KEYS = Object.keys(RANGES);
const RANGE_CATEGORIES = {
  "RFI – Open":       RANGE_KEYS.filter(k => k.startsWith("RFI")),
  "Face un open":     RANGE_KEYS.filter(k => !k.startsWith("RFI") && !k.includes("3-bet") && !k.includes("raise")),
  "RFI vs 3-bet":     RANGE_KEYS.filter(k => k.includes("3-bet") || k.includes("raise")),
};

// ============================================================
// TABLE SVG
// ============================================================
const SEATS = [
  { id:'UTG',  label:'UTG',  angle:270 },
  { id:'UTG1', label:'UTG+1',angle:306 },
  { id:'LJ',   label:'LJ',   angle:342 },
  { id:'HJ',   label:'HJ',   angle: 18 },
  { id:'CO',   label:'CO',   angle: 54 },
  { id:'BTN',  label:'BTN',  angle: 90 },
  { id:'SB',   label:'SB',   angle:198 },
  { id:'BB',   label:'BB',   angle:234 },
];

const parsePositions = (key) => {
  const pm = {
    'UTG':'UTG','UTG+1':'UTG1','UTG+2':'LJ',
    'Lojack':'LJ','LJ':'LJ',
    'Hijack':'HJ','HJ':'HJ',
    'Cutoff':'CO','CO':'CO',
    'Button':'BTN','BTN':'BTN',
    'Small Blind':'SB','SB':'SB',
    'Big Blind':'BB','BB':'BB',
  };
  // RFI patterns
  const rfi = key.match(/^RFI\s[–-]\s(.+)$/);
  if (rfi) return { hero: pm[rfi[1].trim()]||null, villain: null };
  // "X vs Y open/3-bet"
  const vs = key.match(/^([A-Z+0-9/]+)\s+vs\s+([A-Z+0-9/]+)/);
  if (vs) {
    const hero = pm[vs[1]]||null;
    const vraw = vs[2].split('/')[0];
    const villain = pm[vraw]||null;
    return { hero, villain };
  }
  // "SB RFI vs BB 3-bet" / "SB Limp vs BB raise"
  const sbvs = key.match(/^SB\s+\w+\s+vs\s+BB/);
  if (sbvs) return { hero:'SB', villain:'BB' };
  return { hero:null, villain:null };
};

const PokerTable = ({ rangeKey }) => {
  const { hero, villain } = parsePositions(rangeKey);
  const cx=130, cy=72, rx=108, ry=52;
  const coord = (angle) => ({
    x: cx + rx * Math.cos(angle*Math.PI/180),
    y: cy + ry * Math.sin(angle*Math.PI/180),
  });
  return (
    <svg viewBox="0 0 260 144" style={{ width:'100%', maxWidth:260, display:'block' }}>
      <ellipse cx={cx} cy={cy} rx={rx-12} ry={ry-10} fill="#1a5c3a" stroke="#14472d" strokeWidth="3"/>
      <ellipse cx={cx} cy={cy} rx={rx-18} ry={ry-16} fill="none" stroke="#0d6b3d" strokeWidth="1.2" strokeDasharray="4 3"/>
      {SEATS.map(s => {
        const { x, y } = coord(s.angle);
        const isH = s.id===hero, isV = s.id===villain;
        const isBtn = s.id==='BTN';
        const bg = isH?'#2563eb':isV?'#dc2626':'#374151';
        const stroke = isH?'#93c5fd':isV?'#fca5a5':'#6b7280';
        const r = isH||isV ? 14 : 11;
        const lAngle = s.angle > 90 && s.angle < 270 ? s.angle+180 : s.angle;
        const btnOffset = s.angle < 180 ? 20 : -20;
        return (
          <g key={s.id}>
            {isBtn && <>
              <circle cx={x+btnOffset} cy={y-8} r={6} fill="#facc15" stroke="#a16207" strokeWidth="1.2"/>
              <text x={x+btnOffset} y={y-8} textAnchor="middle" dominantBaseline="middle" fontSize="5" fontWeight="700" fill="#78350f">D</text>
            </>}
            <circle cx={x} cy={y} r={r} fill={bg} stroke={stroke} strokeWidth={isH||isV?2:1.2}/>
            <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s.label.length>3?"5":"6"} fontWeight="600" fill="#fff">{s.label}</text>
            {isH && <text x={x} y={y+r+7} textAnchor="middle" fontSize="5" fontWeight="600" fill="#93c5fd">VOUS</text>}
            {isV && <text x={x} y={y+r+7} textAnchor="middle" fontSize="5" fontWeight="600" fill="#fca5a5">OPEN</text>}
          </g>
        );
      })}
    </svg>
  );
};

// ============================================================
// CARTES
// ============================================================
const RANK_DISPLAY = { A:'A',K:'K',Q:'Q',J:'J',T:'10' };
const dr = r => RANK_DISPLAY[r]||r;

const getCardPair = (hand) => {
  if (hand[0]===hand[1]) return [{rank:hand[0],suit:'♠'},{rank:hand[1],suit:'♥'}];
  return hand[2]==='s'
    ? [{rank:hand[0],suit:'♠'},{rank:hand[1],suit:'♠'}]
    : [{rank:hand[0],suit:'♠'},{rank:hand[1],suit:'♥'}];
};

const PlayingCard = ({ rank, suit }) => {
  const red = suit==='♥'||suit==='♦';
  const col = red?'#dc2626':'#1e293b';
  return (
    <div style={{width:50,height:68,background:'#fff',borderRadius:7,border:'1.5px solid #d1d5db',
      display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'4px 6px',
      boxSizing:'border-box',boxShadow:'0 2px 6px rgba(0,0,0,0.15)',flexShrink:0}}>
      <div style={{color:col,fontWeight:700,fontSize:17,lineHeight:1}}>{dr(rank)}</div>
      <div style={{color:col,fontSize:13,textAlign:'center',lineHeight:1}}>{suit}</div>
      <div style={{color:col,fontWeight:700,fontSize:17,lineHeight:1,alignSelf:'flex-end',transform:'rotate(180deg)'}}>{dr(rank)}</div>
    </div>
  );
};

// ============================================================
// HAND MATRIX
// ============================================================
const HandMatrix = ({ range, highlightHand }) => {
  const s=31;
  return (
    <div style={{overflowX:'auto'}}>
      <div style={{display:'grid',gridTemplateColumns:`repeat(${ranks.length},${s}px)`,gap:2,minWidth:ranks.length*(s+2)}}>
        {ranks.map((r1,i)=>ranks.map((r2,j)=>{
          const hand = i===j?`${r1}${r1}`:i<j?`${r1}${r2}s`:`${r2}${r1}o`;
          const action = range[hand]||'Fold';
          const col = ACTION_COLORS[action]||ACTION_COLORS['Fold'];
          const isHL = hand===highlightHand;
          return (
            <div key={`${i}-${j}`} title={`${hand}: ${action}`} style={{
              width:s,height:s,background:col.bg,borderRadius:3,
              display:'flex',alignItems:'center',justifyContent:'center',
              fontSize:8,fontWeight:600,color:'#fff',
              border:isHL?'2px solid #fff':'1px solid rgba(0,0,0,0.1)',
              outline:isHL?'2px solid #000':'none',boxSizing:'border-box',
            }}>{i<=j?r1+r2:r2+r1}</div>
          );
        }))}
      </div>
    </div>
  );
};

// ============================================================
// STATS
// ============================================================
const StatsBar = ({ correct, total, streak }) => {
  const pct = total===0?0:Math.round((correct/total)*100);
  return (
    <div style={{display:'flex',gap:14,alignItems:'center',padding:'6px 0'}}>
      <div style={{textAlign:'center',minWidth:42}}>
        <div style={{fontSize:19,fontWeight:500,color:'var(--color-text-primary)'}}>{pct}%</div>
        <div style={{fontSize:11,color:'var(--color-text-secondary)'}}>Précision</div>
      </div>
      <div style={{flex:1,height:6,background:'var(--color-border-tertiary)',borderRadius:3,overflow:'hidden'}}>
        <div style={{width:`${pct}%`,height:'100%',background:pct>=80?'#22c55e':pct>=60?'#f59e0b':'#ef4444',borderRadius:3,transition:'width 0.4s'}}/>
      </div>
      <div style={{textAlign:'center',minWidth:42}}>
        <div style={{fontSize:19,fontWeight:500,color:'var(--color-text-primary)'}}>{correct}/{total}</div>
        <div style={{fontSize:11,color:'var(--color-text-secondary)'}}>Score</div>
      </div>
      <div style={{textAlign:'center',minWidth:42}}>
        <div style={{fontSize:19,fontWeight:500,color:streak>=5?'#f59e0b':'var(--color-text-primary)'}}>{streak}{streak>=5?' 🔥':''}</div>
        <div style={{fontSize:11,color:'var(--color-text-secondary)'}}>Série</div>
      </div>
    </div>
  );
};

// ============================================================
// APP
// ============================================================
export default function App() {
  const [screen,setScreen]           = useState('menu');
  const [selectedRanges,setSel]      = useState([]);
  const [modeLabel,setModeLabel]     = useState('');
  const [hand,setHand]               = useState(null);
  const [rangeKey,setRangeKey]       = useState('');
  const [correctAction,setCorrAct]   = useState('');
  const [availActs,setAvailActs]     = useState([]);
  const [answered,setAnswered]       = useState(null);
  const [chosen,setChosen]           = useState('');
  const [correct,setCorrect]         = useState(0);
  const [total,setTotal]             = useState(0);
  const [streak,setStreak]           = useState(0);
  const [showMatrix,setShowMatrix]   = useState(false);
  const pendingRef = useRef([]);

  const buildQ = useCallback((ranges) => {
    const rKey = ranges[Math.floor(Math.random()*ranges.length)];
    const range = RANGES[rKey];
    const h = ALL_HANDS[Math.floor(Math.random()*ALL_HANDS.length)];
    const action = range[h];
    const uniq = [...new Set(Object.values(range))];
    const wrong = uniq.filter(a=>a!==action).sort(()=>Math.random()-0.5).slice(0,3);
    const options = [...wrong,action].sort(()=>Math.random()-0.5);
    return { rKey, h, action, options };
  }, []);

  const applyQ = useCallback(({rKey,h,action,options}) => {
    setRangeKey(rKey); setHand(h); setCorrAct(action); setAvailActs(options);
    setAnswered(null); setChosen(''); setShowMatrix(false);
  }, []);

  const nextQ = useCallback((ranges, wasCorrect, wrongQ) => {
    if (!wasCorrect && wrongQ) pendingRef.current.splice(2,0,wrongQ);
    if (pendingRef.current.length>0) { applyQ(pendingRef.current.shift()); }
    else { const q=buildQ(ranges); applyQ({rKey:q.rKey,h:q.h,action:q.action,options:q.options}); }
  }, [buildQ,applyQ]);

  const startQuiz = (ranges, label) => {
    setSel(ranges); setModeLabel(label);
    setCorrect(0); setTotal(0); setStreak(0);
    pendingRef.current=[];
    const q=buildQ(ranges); applyQ({rKey:q.rKey,h:q.h,action:q.action,options:q.options});
    setScreen('quiz');
  };

  const handleAnswer = (action) => {
    if (answered) return;
    setChosen(action);
    const ok = action===correctAction;
    setAnswered(ok?'correct':'wrong');
    setTotal(t=>t+1);
    if (ok){ setCorrect(c=>c+1); setStreak(s=>s+1); }
    else setStreak(0);
    if (ok) setTimeout(()=>nextQ(selectedRanges,true,null),500);
  };

  const handleNext = () => {
    const wrongQ={rKey:rangeKey,h:hand,action:correctAction,options:availActs};
    nextQ(selectedRanges,false,wrongQ);
  };

  const cards = hand ? getCardPair(hand) : [];

  if (screen==='menu') return (
    <div style={{padding:'1.5rem 1rem',maxWidth:680,margin:'0 auto'}}>
      <h2 style={{fontSize:22,fontWeight:500,marginBottom:4}}>GTO Preflop Trainer</h2>
      <p style={{fontSize:14,color:'var(--color-text-secondary)',margin:'0 0 20px'}}>100 BB · {RANGE_KEYS.length} situations · PokerCoaching charts</p>
      <button onClick={()=>startQuiz(RANGE_KEYS,'Toutes les ranges')} style={{
        width:'100%',padding:'13px 20px',marginBottom:16,
        background:'#4f46e5',color:'#fff',border:'none',borderRadius:12,
        fontSize:15,fontWeight:500,cursor:'pointer',
        display:'flex',alignItems:'center',justifyContent:'space-between',
      }}>
        <span>🎰 Mode Mixte — Toutes les ranges</span>
        <span style={{fontSize:12,opacity:0.8}}>{RANGE_KEYS.length} situations</span>
      </button>
      {Object.entries(RANGE_CATEGORIES).map(([cat,keys])=>(
        <div key={cat} style={{marginBottom:18}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:7}}>
            <h3 style={{fontSize:12,fontWeight:500,color:'var(--color-text-secondary)',margin:0,textTransform:'uppercase',letterSpacing:1}}>{cat}</h3>
            <button onClick={()=>startQuiz(keys,cat)} style={{fontSize:12,padding:'4px 10px',border:'0.5px solid var(--color-border-secondary)',borderRadius:6,background:'transparent',color:'var(--color-text-primary)',cursor:'pointer'}}>Tout jouer →</button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:7}}>
            {keys.map(k=>(
              <button key={k} onClick={()=>startQuiz([k],k)} style={{
                padding:'9px 11px',textAlign:'left',
                background:'var(--color-background-primary)',border:'0.5px solid var(--color-border-tertiary)',
                borderRadius:9,cursor:'pointer',fontSize:12,color:'var(--color-text-primary)',lineHeight:1.35,
              }}>{k}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  // QUIZ
  return (
    <div style={{padding:'1rem',maxWidth:680,margin:'0 auto'}}>
      <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}>
        <button onClick={()=>setScreen('menu')} style={{background:'transparent',border:'0.5px solid var(--color-border-tertiary)',borderRadius:8,padding:'5px 11px',fontSize:13,cursor:'pointer',color:'var(--color-text-primary)'}}>← Menu</button>
        <span style={{fontSize:12,color:'var(--color-text-secondary)',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{modeLabel}</span>
      </div>

      <StatsBar correct={correct} total={total} streak={streak}/>

      <div style={{background:'var(--color-background-primary)',border:'0.5px solid var(--color-border-tertiary)',borderRadius:14,padding:'14px',marginBottom:12,marginTop:6}}>
        <div style={{display:'flex',gap:14,alignItems:'center'}}>
          <div style={{flexShrink:0,width:150}}><PokerTable rangeKey={rangeKey}/></div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:10,color:'var(--color-text-secondary)',fontWeight:500,textTransform:'uppercase',letterSpacing:0.8,marginBottom:3}}>Situation</div>
            <div style={{fontSize:14,fontWeight:500,color:'var(--color-text-primary)',marginBottom:12,lineHeight:1.35}}>{rangeKey}</div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              {cards.map((c,i)=><PlayingCard key={i} rank={c.rank} suit={c.suit}/>)}
              <div style={{marginLeft:6}}>
                <div style={{fontSize:17,fontWeight:500,color:'var(--color-text-primary)',lineHeight:1}}>{hand}</div>
                <div style={{fontSize:11,color:'var(--color-text-secondary)',marginTop:2}}>
                  {hand&&(hand[0]===hand[1]?'Paire':hand.endsWith('s')?'Suited':'Offsuit')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Boutons réponse */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:8,marginBottom:10}}>
        {availActs.map(action=>{
          const ac=ACTION_COLORS[action];
          let bg='transparent',color=ac.bg,border=`2px solid ${ac.border}`,opacity=1;
          if (answered){
            if (action===correctAction){bg=ac.bg;color='#fff';}
            else if (action===chosen){bg='#fee2e2';color='#dc2626';border='2px solid #dc2626';opacity=0.85;}
            else opacity=0.22;
          }
          return (
            <button key={action} onClick={()=>handleAnswer(action)} disabled={!!answered} style={{
              padding:'12px 8px',borderRadius:10,border,background:bg,color,
              fontSize:14,fontWeight:500,cursor:answered?'default':'pointer',opacity,transition:'all 0.15s',
            }}>{action}</button>
          );
        })}
      </div>

      {/* Feedback mauvaise réponse */}
      {answered==='wrong'&&(
        <div style={{background:'#fef2f2',border:'1px solid #fecaca',borderRadius:11,padding:'12px',marginBottom:10}}>
          <div style={{fontSize:14,fontWeight:500,color:'#dc2626',marginBottom:7}}>
            ✗ Incorrect — bonne réponse :&nbsp;
            <span style={{background:ACTION_COLORS[correctAction]?.bg,color:'#fff',padding:'2px 10px',borderRadius:20,fontSize:12}}>{correctAction}</span>
          </div>
          <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
            <button onClick={()=>setShowMatrix(s=>!s)} style={{fontSize:12,color:'#6b7280',background:'transparent',border:'none',cursor:'pointer',padding:0,textDecoration:'underline'}}>
              {showMatrix?'Masquer la range':'Voir la range complète'}
            </button>
            <span style={{fontSize:11,color:'#9ca3af'}}>Reviendra dans ~3 questions</span>
          </div>
        </div>
      )}

      {showMatrix&&answered==='wrong'&&(
        <div style={{background:'var(--color-background-primary)',border:'0.5px solid var(--color-border-tertiary)',borderRadius:11,padding:'11px',marginBottom:10}}>
          <div style={{fontSize:11,fontWeight:500,marginBottom:7,color:'var(--color-text-secondary)'}}>
            {rangeKey} — <span style={{fontWeight:400,color:'var(--color-text-tertiary)'}}>surligné : {hand}</span>
          </div>
          <HandMatrix range={RANGES[rangeKey]} highlightHand={hand}/>
          <div style={{display:'flex',flexWrap:'wrap',gap:5,marginTop:9}}>
            {ACTIONS.filter(a=>Object.values(RANGES[rangeKey]).includes(a)).map(a=>(
              <span key={a} style={{fontSize:10,padding:'2px 8px',borderRadius:20,background:ACTION_COLORS[a].bg,color:'#fff'}}>{a}</span>
            ))}
          </div>
        </div>
      )}

      {answered==='wrong'&&(
        <button onClick={handleNext} style={{width:'100%',padding:'12px',borderRadius:11,background:'#1e293b',color:'#fff',fontSize:14,fontWeight:500,border:'none',cursor:'pointer'}}>
          Question suivante →
        </button>
      )}
    </div>
  );
}
